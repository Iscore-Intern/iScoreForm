import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../components/form/Button';
import Checkbox from '../components/form/Checkbox';
import FormSection from '../components/form/FormSection';
import QuestionField from '../components/form/QuestionField';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';
import { usePrizeDrawStore } from '../store/prizeDraw.store';
import { MAX_UPLOAD_BYTES, isAcceptedUpload } from '../utils/uploads';
import InvalidLinkPage from './InvalidLinkPage';
import { computeVisibility, questionKeyOf } from '../shared/branching';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const today = () => new Date().toISOString().slice(0, 10);

const emptyEntry = () => ({ name: '', employeeId: '', email: '', phone: '', consent: false });

export default function EnterPrizeDrawPage({ id }) {
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyEntry);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  // The employee ID the server has told us already entered. Held separately
  // from `errors` because handleSubmit rebuilds that object from scratch.
  const [duplicateId, setDuplicateId] = useState('');
  const [done, setDone] = useState(false);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);
  // The employee ID a background duplicate check was started for, so a slow
  // reply about an ID the entrant has since edited can be discarded.
  const checkedIdRef = useRef('');

  const { activeItem: form, isLoading, error: storeError, fetchPrizeDrawById, submitEntry, checkDuplicate, clearError } = usePrizeDrawStore();

  useEffect(() => {
    fetchPrizeDrawById(id);
    return () => clearError();
  }, [id, fetchPrizeDrawById, clearError]);

  useEffect(() => {
    if (shouldFocus.current && firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      shouldFocus.current = false;
    }
  });

  const setField = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const setAnswer = (questionId, value) =>
    setAnswers((current) => ({ ...current, [questionId]: value }));

  // Editing the ID invalidates whatever the last check said about it.
  const handleEmployeeIdChange = (event) => {
    setValues((current) => ({ ...current, employeeId: event.target.value }));
    setDuplicateId('');
    setErrors((current) => {
      if (!current.employeeId) return current;
      const { employeeId: _removed, ...rest } = current;
      return rest;
    });
  };

  // Tell the entrant they have already entered before they fill the rest in.
  const handleEmployeeIdBlur = async () => {
    const value = values.employeeId.trim();
    checkedIdRef.current = value;
    if (!value) return;

    const hasEntered = await checkDuplicate(id, value);
    // Ignore a reply for an ID that is no longer in the field.
    if (!hasEntered || checkedIdRef.current !== value) return;

    setDuplicateId(value);
    setErrors((current) => ({ ...current, employeeId: t('validation.alreadyEntered') }));
  };

  // Populated only when the creator gated this draw behind a questionnaire.
  const questions = useMemo(() => form?.questionnaire?.questions || [], [form]);

  // Same evaluator the questionnaire responder uses — this screen is a
  // second responder runtime sharing the same server submit path, so it
  // must hide questions exactly the same way or a gated draw would show
  // questions the respondent should never see.
  const visibility = useMemo(
    () => computeVisibility(questions, new Map(Object.entries(answers))),
    [questions, answers],
  );
  const isShown = (question) => visibility.get(questionKeyOf(question)) !== false;
  const visibleQuestions = questions.filter(isShown);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form) return;

    const nextErrors = {};

    if (!values.name.trim()) nextErrors.name = t('validation.nameRequired');
    if (!values.employeeId.trim()) nextErrors.employeeId = t('validation.employeeIdRequired');
    else if (values.employeeId.trim() === duplicateId) nextErrors.employeeId = t('validation.alreadyEntered');
    if (!values.email.trim()) nextErrors.email = t('validation.emailRequired');
    else if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = t('validation.emailInvalid');
    if (!values.consent) nextErrors.consent = t('validation.consentRequired');

    // Gated draws carry the questionnaire on this same screen. A hidden
    // question — even a required one — must never block entry.
    visibleQuestions.forEach((question) => {
      const key = questionKeyOf(question);
      const answer = answers[key];
      const isFile = question.type === 'file';
      const isCheckbox = question.type === 'checkbox';
      const blank = isFile
        ? !answer
        : isCheckbox
          ? !Array.isArray(answer) || answer.length === 0
          : typeof answer === 'string'
            ? !answer.trim()
            : answer === undefined || answer === null;

      if (question.isRequired && blank) {
        if (question.type === 'multipleChoice' || question.type === 'checkbox') nextErrors[key] = t('validation.chooseOption');
        else if (question.type === 'rating') nextErrors[key] = t('validation.chooseRating');
        else nextErrors[key] = t('validation.answerRequired');
      }


      if (!blank && question.type === 'email' && !EMAIL_PATTERN.test(String(answer).trim())) {
        nextErrors[key] = t('validation.emailInvalid');
      }

      if (!blank && isFile && !isAcceptedUpload(answer)) {
        nextErrors[key] = t('validation.fileType');
      }

      if (!blank && isFile && answer.size > MAX_UPLOAD_BYTES) {
        nextErrors[key] = t('validation.fileTooLarge', { max: 10 });
      }
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      shouldFocus.current = true;
      return;
    }

    const payload = new FormData();
    payload.append('name', values.name.trim());
    payload.append('employeeId', values.employeeId.trim());
    payload.append('email', values.email.trim());
    if (values.phone.trim()) payload.append('phone', values.phone.trim());
    payload.append('consent', values.consent);

    if (visibleQuestions.length) {
      // Hidden questions are never sent — the server re-derives visibility
      // independently anyway, so this is a courtesy, not the enforcement point.
      const responses = visibleQuestions.map((question) => {
        // Matched by identity server-side rather than by wording.
        const questionKey = questionKeyOf(question);
        const answer = answers[questionKey];
        if (question.type === 'file') {
          if (answer) payload.append(`file_${question._id}`, answer);
          return { question: question.text, questionKey, type: question.type, answer: null };
        }
        return {
          question: question.text,
          questionKey,
          type: question.type,
          answer: typeof answer === 'string' ? answer.trim() : answer,
        };
      });
      payload.append('responses', JSON.stringify(responses));
    }

    try {
      await submitEntry(id, payload);
      setDone(true);
    } catch (err) {
      // The banner shows the server's message; point at the field too so it is
      // obvious which detail needs changing.
      if (err.status === 409) {
        setDuplicateId(values.employeeId.trim());
        setErrors({ employeeId: t('validation.alreadyEntered') });
        shouldFocus.current = true;
      }
      // Anything else is left to the store's banner.
    }
  };

  if (isLoading && !form) {
    return <PageShell title="Loading..."><p>Loading form...</p></PageShell>;
  }

  if (!form) {
    return <InvalidLinkPage />;
  }

  // Manual draws are managed directly by an administrator.
  if (form.entryMethod === 'manual') {
    return (
      <PageShell title={form.title} subtitle={form.description || undefined}>
        <div className="notice">
          <h2 className="notice__title">{t('respond.manualDrawTitle')}</h2>
          <p className="notice__body">{t('respond.manualDrawBody')}</p>
        </div>
      </PageShell>
    );
  }

  // The draw only accepts entries inside its own window.
  const now = today();
  if (now < form.startDate.slice(0,10) || now >= form.endDate.slice(0,10)) {
    const before = now < form.startDate.slice(0,10);
    return (
      <PageShell title={form.title}>
        <div className="notice">
          <h2 className="notice__title">{t('respond.notOpenTitle')}</h2>
          <p className="notice__body">
            {before
              ? t('respond.notOpenBefore', { date: new Date(form.startDate).toLocaleDateString() })
              : t('respond.notOpenAfter', { date: new Date(form.endDate).toLocaleDateString() })}
          </p>
        </div>
      </PageShell>
    );
  }

  if (done) {
    return (
      <PageShell title={form.title}>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('respond.enteredTitle')}</h2>
          <p className="success__body">{t('respond.enteredBody', { title: form.title })}</p>
        </div>
      </PageShell>
    );
  }

  const firstErrorField = ['name', 'employeeId', 'email', 'consent'].find((field) => errors[field]);
  const firstInvalidQuestion = firstErrorField
    ? undefined
    : visibleQuestions.find((question) => errors[questionKeyOf(question)]);
  const firstInvalidQuestionKey = firstInvalidQuestion ? questionKeyOf(firstInvalidQuestion) : undefined;

  return (
    <PageShell title={form.title} subtitle={form.description || undefined}>
      <form onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">{t('validation.fixHighlighted')}</div>
        )}
        {storeError && <div className="form-alert" role="alert">{storeError}</div>}

        <FormSection title={t('respond.prizeLabel')} icon="gift">
          <p className="prize-callout">{form.prizeDetails}</p>
          <p className="prize-callout__meta">{t('respond.closesOn', { date: new Date(form.endDate).toLocaleDateString() })}</p>
        </FormSection>

        <FormSection title={t('respond.yourDetails')} icon="document">
          <TextField
            ref={firstErrorField === 'name' ? firstInvalidRef : undefined}
            label={t('respond.fullName')}
            placeholder={t('respond.fullNamePlaceholder')}
            maxLength={120}
            autoComplete="name"
            value={values.name}
            error={errors.name}
            onChange={setField('name')}
            dir="auto"
          />
          <TextField
            ref={firstErrorField === 'employeeId' ? firstInvalidRef : undefined}
            label={t('respond.employeeId')}
            placeholder={t('respond.employeeIdPlaceholder')}
            maxLength={60}
            value={values.employeeId}
            error={errors.employeeId}
            onChange={handleEmployeeIdChange}
            onBlur={handleEmployeeIdBlur}
            dir="auto"
          />
          <TextField
            ref={firstErrorField === 'email' ? firstInvalidRef : undefined}
            label={t('respond.email')}
            placeholder={t('respond.emailPlaceholder')}
            type="email"
            maxLength={160}
            autoComplete="email"
            value={values.email}
            error={errors.email}
            onChange={setField('email')}
          />
          <TextField
            label={t('respond.phone')}
            placeholder={t('respond.phonePlaceholder')}
            type="tel"
            maxLength={40}
            autoComplete="tel"
            value={values.phone}
            onChange={setField('phone')}
          />
          <Checkbox
            ref={firstErrorField === 'consent' ? firstInvalidRef : undefined}
            label={t('respond.consent')}
            checked={values.consent}
            error={errors.consent}
            onChange={(checked) => setValues((current) => ({ ...current, consent: checked }))}
          />
        </FormSection>

        {visibleQuestions.length > 0 && (
          <FormSection
            title={form.questionnaire.title}
            description={form.questionnaire.description || t('respond.questionnaireGateHint')}
            icon="list"
          >
            {visibleQuestions.map((question, index) => {
              const key = questionKeyOf(question);
              return (
                <div key={question._id} className="gated-question">
                  <p className="respond__counter">
                    {t('respond.questionOf', { number: index + 1, total: visibleQuestions.length })}
                  </p>
                  <QuestionField
                    question={question}
                    error={errors[key]}
                    value={answers[key]}
                    onChange={(value) => setAnswer(key, value)}
                    inputRef={key === firstInvalidQuestionKey ? firstInvalidRef : undefined}
                  />
                </div>
              );
            })}
          </FormSection>
        )}

        <div className="form-actions">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? t('respond.entering') : t('respond.enterSubmit')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
