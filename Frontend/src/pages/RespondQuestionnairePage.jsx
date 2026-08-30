import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import FormSection from '../components/form/FormSection';
import TextField from '../components/form/TextField';
import QuestionField from '../components/form/QuestionField';
import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';
import { useQuestionnaireStore } from '../store/questionnaire.store';
import { MAX_UPLOAD_BYTES, isAcceptedUpload } from '../utils/uploads';
import InvalidLinkPage from './InvalidLinkPage';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RespondQuestionnairePage({ id }) {
  const { t } = useLanguage();
  const [employeeId, setEmployeeId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  // The employee ID the server has told us already answered. Held separately
  // from `errors` because handleSubmit rebuilds that object from scratch.
  const [duplicateId, setDuplicateId] = useState('');
  const [done, setDone] = useState(false);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);
  // The employee ID a background duplicate check was started for, so a slow
  // reply about an ID the responder has since edited can be discarded.
  const checkedIdRef = useRef('');

  const { activeItem: form, isLoading, error: storeError, fetchQuestionnaireById, submitResponse, checkDuplicate, clearError } = useQuestionnaireStore();

  useEffect(() => {
    fetchQuestionnaireById(id);
    return () => clearError();
  }, [id, fetchQuestionnaireById, clearError]);

  useEffect(() => {
    if (shouldFocus.current && firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      shouldFocus.current = false;
    }
  });

  const setAnswer = (qId, value) => setAnswers((current) => ({ ...current, [qId]: value }));

  // Editing the ID invalidates whatever the last check said about it.
  const handleEmployeeIdChange = (event) => {
    setEmployeeId(event.target.value);
    setDuplicateId('');
    setErrors((current) => {
      if (!current.employeeId) return current;
      const { employeeId: _removed, ...rest } = current;
      return rest;
    });
  };

  // Tell the responder they have already answered before they fill the rest in.
  const handleEmployeeIdBlur = async () => {
    const value = employeeId.trim();
    checkedIdRef.current = value;
    if (!value) return;

    const hasResponded = await checkDuplicate(id, value);
    // Ignore a reply for an ID that is no longer in the field.
    if (!hasResponded || checkedIdRef.current !== value) return;

    setDuplicateId(value);
    setErrors((current) => ({ ...current, employeeId: t('validation.alreadySubmitted') }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form) return;

    const nextErrors = {};
    
    if (!employeeId.trim()) {
      nextErrors.employeeId = t('validation.employeeIdRequired') || 'Employee ID is required';
    } else if (employeeId.trim() === duplicateId) {
      nextErrors.employeeId = t('validation.alreadySubmitted');
    }

    if (!firstName.trim()) {
      nextErrors.firstName = t('validation.firstNameRequired') || 'First name is required';
    }

    if (!lastName.trim()) {
      nextErrors.lastName = t('validation.lastNameRequired') || 'Last name is required';
    }

    form.questions.forEach((question) => {
      const answer = answers[question._id];
      const isFile = question.type === 'file';
      const blank = isFile ? !answer : (typeof answer === 'string' ? !answer.trim() : answer === undefined || answer === null);
      
      if (question.isRequired && blank) {
        if (question.type === 'multipleChoice') nextErrors[question._id] = t('validation.chooseOption');
        else if (question.type === 'rating') nextErrors[question._id] = t('validation.chooseRating');
        else nextErrors[question._id] = t('validation.answerRequired');
      }

      if (!blank && question.type === 'email' && !EMAIL_PATTERN.test(answer.trim())) {
        nextErrors[question._id] = t('validation.emailInvalid') || 'Invalid email address';
      }
      
      if (!blank && question.type === 'file' && !isAcceptedUpload(answer)) {
        nextErrors[question._id] = t('validation.fileType');
      }

      if (!blank && question.type === 'file' && answer.size > MAX_UPLOAD_BYTES) {
        nextErrors[question._id] = t('validation.fileTooLarge', { max: 10 });
      }
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      shouldFocus.current = true;
      return;
    }

    // Build FormData payload
    const formData = new FormData();
    formData.append('employeeId', employeeId.trim());
    formData.append('firstName', firstName.trim());
    formData.append('lastName', lastName.trim());
    
    const responsesPayload = form.questions.map((question) => {
      const answer = answers[question._id];
      const isFile = question.type === 'file';
      const val = typeof answer === 'string' ? answer.trim() : answer;
      
      if (isFile && answer) {
        formData.append(`file_${question._id}`, answer);
        return { question: question.text, type: question.type, answer: null }; // File is handled via multer
      } else {
        return { question: question.text, type: question.type, answer: val };
      }
    });

    formData.append('responses', JSON.stringify(responsesPayload));

    try {
      await submitResponse(id, formData);
      setDone(true);
    } catch (err) {
      // The banner shows the server's message; point at the field too so it is
      // obvious which answer needs changing.
      if (err.status === 409) {
        setDuplicateId(employeeId.trim());
        setErrors({ employeeId: t('validation.alreadySubmitted') });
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

  if (form.endDate) {
    const endOfDay = new Date(form.endDate);
    endOfDay.setHours(0, 0, 0, 0);
    if (new Date() >= endOfDay) {
      return (
        <PageShell title={form.title}>
          <div className="success" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <h2 className="success__title">{t('respond.notOpenTitleGeneric') || 'This form is closed'}</h2>
            <p className="success__body">{t('respond.notOpenAfterGeneric', { date: new Date(form.endDate).toLocaleDateString() }) || `Entries closed on ${new Date(form.endDate).toLocaleDateString()}.`}</p>
          </div>
        </PageShell>
      );
    }
  }

  if (done) {
    return (
      <PageShell title={form.title}>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('respond.successTitle')}</h2>
          <p className="success__body">{t('respond.successBody', { title: form.title })}</p>
        </div>
      </PageShell>
    );
  }

  // Determine which field should get focus on error
  const firstErrorKey = Object.keys(errors)[0];

  return (
    <PageShell title={form.title} subtitle={form.description || undefined}>
      {form.imageBanner && (
        <div style={{ marginBottom: '2rem' }}>
          <img 
            src={`http://localhost:3000${form.imageBanner}`} 
            alt="Form Banner" 
            style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', borderRadius: '8px' }} 
          />
        </div>
      )}
      
      <form onSubmit={handleSubmit} noValidate encType="multipart/form-data">
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">{t('validation.fixHighlighted')}</div>
        )}
        {storeError && <div className="form-alert" role="alert">{storeError}</div>}

        <FormSection title={t('respond.yourDetails') || 'Your Details'}>
          <TextField
            ref={firstErrorKey === 'employeeId' ? firstInvalidRef : undefined}
            label={`${t('respond.employeeId') || 'Employee ID'} *`}
            value={employeeId}
            error={errors.employeeId}
            onChange={handleEmployeeIdChange}
            onBlur={handleEmployeeIdBlur}
            dir="auto"
          />
          <TextField
            ref={firstErrorKey === 'firstName' ? firstInvalidRef : undefined}
            label={`${t('respond.firstName') || 'First Name'} *`}
            placeholder={t('respond.firstNamePlaceholder') || 'Enter your first name'}
            value={firstName}
            error={errors.firstName}
            onChange={(e) => setFirstName(e.target.value)}
            dir="auto"
          />
          <TextField
            ref={firstErrorKey === 'lastName' ? firstInvalidRef : undefined}
            label={`${t('respond.lastName') || 'Last Name'} *`}
            placeholder={t('respond.lastNamePlaceholder') || 'Enter your last name'}
            value={lastName}
            error={errors.lastName}
            onChange={(e) => setLastName(e.target.value)}
            dir="auto"
          />
        </FormSection>

        {form.questions.map((question, index) => (
          <FormSection key={question._id}>
            <p className="respond__counter">
              {t('respond.questionOf', { number: index + 1, total: form.questions.length })}
            </p>
            <QuestionField
              question={question}
              error={errors[question._id]}
              value={answers[question._id]}
              onChange={(val) => setAnswer(question._id, val)}
              inputRef={question._id === firstErrorKey ? firstInvalidRef : undefined}
            />
          </FormSection>
        ))}

        <div className="form-actions">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Submitting...' : t('respond.submit')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
