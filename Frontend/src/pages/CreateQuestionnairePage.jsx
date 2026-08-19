import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import FormSection from '../components/form/FormSection';
import TextArea from '../components/form/TextArea';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import ShareLink from '../components/ShareLink';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl, encodeQuestionnaire } from '../utils/formLink';
import { DESCRIPTION_MAX, TITLE_MAX, hasErrors, validateQuestionnaire } from '../utils/validation';
import QuestionEditor from './questionnaire/QuestionEditor';

const newQuestion = () => ({ id: crypto.randomUUID(), text: '', type: 'short', options: [] });

const emptyForm = () => ({ title: '', description: '', questions: [newQuestion()] });

export default function CreateQuestionnairePage({ onNavigate }) {
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    if (shouldFocus.current && firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      shouldFocus.current = false;
    }
  });

  const setField = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const updateQuestion = (updated) => {
    setValues((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === updated.id ? updated : question,
      ),
    }));
  };

  const addQuestion = () => {
    setValues((current) => ({ ...current, questions: [...current.questions, newQuestion()] }));
  };

  const removeQuestion = (id) => {
    setValues((current) => ({
      ...current,
      questions: current.questions.filter((question) => question.id !== id),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateQuestionnaire(values, t);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      shouldFocus.current = true;
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      questions: values.questions.map(({ text, type, options }) => ({
        text: text.trim(),
        type,
        ...(type === 'multipleChoice'
          ? { options: options.map((option) => option.value.trim()).filter(Boolean) }
          : {}),
      })),
    };

    console.log('Questionnaire payload', payload);
    setSaved(payload);
  };

  const reset = () => {
    setValues(emptyForm());
    setErrors({});
    setSaved(null);
  };

  if (saved) {
    return (
      <PageShell title={t('questionnaire.pageTitle')} activePage="questionnaire" onNavigate={onNavigate}>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('questionnaire.successTitle')}</h2>
          <p className="success__body">
            {t('questionnaire.successBody', { title: saved.title, count: saved.questions.length })}
          </p>
          <ShareLink url={buildFormUrl(encodeQuestionnaire(saved))} />
          <Button onClick={reset}>{t('common.createAnother')}</Button>
        </div>
      </PageShell>
    );
  }

  const firstInvalidQuestionId = errors.title
    ? null
    : values.questions.find((question) => errors.questions?.[question.id]?.text)?.id;

  return (
    <PageShell
      title={t('questionnaire.pageTitle')}
      subtitle={t('questionnaire.pageSubtitle')}
      activePage="questionnaire"
      onNavigate={onNavigate}
    >
      <form onSubmit={handleSubmit} noValidate>
        {hasErrors(errors) && <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>}

        <FormSection title={t('questionnaire.basicSection')} icon="document">
          <TextField
            ref={errors.title ? firstInvalidRef : undefined}
            label={t('questionnaire.title')}
            placeholder={t('questionnaire.titlePlaceholder')}
            maxLength={TITLE_MAX}
            value={values.title}
            error={errors.title}
            onChange={setField('title')}
          />
          <TextArea
            label={t('questionnaire.description')}
            hint={t('common.optional')}
            placeholder={t('questionnaire.descriptionPlaceholder')}
            maxLength={DESCRIPTION_MAX}
            value={values.description}
            error={errors.description}
            onChange={setField('description')}
          />
        </FormSection>

        <FormSection title={t('questionnaire.questionsSection')} description={t('questionnaire.questionsHint')} icon="list">
          {values.questions.map((question, index) => (
            <QuestionEditor
              key={question.id}
              question={question}
              index={index}
              errors={errors.questions?.[question.id]}
              canRemove={values.questions.length > 1}
              onChange={updateQuestion}
              onRemove={() => removeQuestion(question.id)}
              firstInvalidRef={question.id === firstInvalidQuestionId ? firstInvalidRef : undefined}
            />
          ))}
          <Button variant="secondary" onClick={addQuestion}>
            {t('questionnaire.addQuestion')}
          </Button>
        </FormSection>

        <div className="form-actions">
          <Button type="submit">{t('questionnaire.submit')}</Button>
          <Button variant="ghost" onClick={reset}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
