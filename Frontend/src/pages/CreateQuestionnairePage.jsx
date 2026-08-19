import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import FormSection from '../components/form/FormSection';
import TextArea from '../components/form/TextArea';
import TextField from '../components/form/TextField';
import Select from '../components/form/Select';
import PageShell from '../components/layout/PageShell';
import ShareLink from '../components/ShareLink';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl } from '../utils/formLink';
import { DESCRIPTION_MAX, TITLE_MAX, hasErrors, validateQuestionnaire } from '../utils/validation';
import QuestionEditor from './questionnaire/QuestionEditor';
import { useQuestionnaireStore } from '../store/questionnaire.store';

const newQuestion = () => ({ id: crypto.randomUUID(), text: '', type: 'short', isRequired: false, options: [] });

const emptyForm = () => ({ title: '', description: '', endDate: '', formType: 'standard', questions: [newQuestion()] });

import { useNavigate } from 'react-router-dom';

export default function CreateQuestionnairePage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyForm);
  const [bannerFile, setBannerFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [bannerError, setBannerError] = useState(null);
  const firstInvalidRef = useRef(null);
  const fileInputRef = useRef(null);
  const shouldFocus = useRef(false);

  const { createQuestionnaire, uploadBanner, isLoading, error: storeError, clearError } = useQuestionnaireStore();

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    clearError();
    setBannerError(null);
    const nextErrors = validateQuestionnaire(values, t);
    
    // Validate endDate if provided
    if (values.endDate) {
      const end = new Date(values.endDate);
      if (isNaN(end.getTime())) {
        nextErrors.endDate = t('validation.required') || 'Invalid date';
      }
    }
    
    // Check banner file size
    if (bannerFile && bannerFile.size > 2 * 1024 * 1024) {
      nextErrors.banner = 'Banner file must be under 2MB';
    }

    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      shouldFocus.current = true;
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      endDate: values.endDate ? new Date(values.endDate).toISOString() : undefined,
      formType: values.formType,
      questions: values.questions.map(({ text, type, options, isRequired }) => ({
        text: text.trim(),
        type,
        isRequired,
        ...(type === 'multipleChoice'
          ? { options: options.map((option) => option.value.trim()).filter(Boolean) }
          : {}),
      })),
    };

    try {
      const data = await createQuestionnaire(payload);
      
      // Upload banner if selected
      if (bannerFile) {
        try {
          const formData = new FormData();
          formData.append('banner', bannerFile);
          await uploadBanner(data._id, formData);
        } catch (bannerErr) {
          // Banner failed but form was created
          setBannerError(bannerErr.message || 'Failed to upload banner image.');
        }
      }

      setSaved(data);
    } catch (err) {
      // Store handles error for form creation
    }
  };

  const reset = () => {
    setValues(emptyForm());
    setBannerFile(null);
    setErrors({});
    setBannerError(null);
    setSaved(null);
    clearError();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (saved) {
    return (
      <PageShell title={t('questionnaire.pageTitle')} showToggle>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('questionnaire.successTitle')}</h2>
          <p className="success__body">
            {t('questionnaire.successBody', { title: saved.title, count: saved.questions.length })}
          </p>
          {bannerError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '1rem', backgroundColor: '#fff3cd', color: '#856404', borderColor: '#ffeeba' }}>
              <strong>Warning:</strong> {bannerError}
            </div>
          )}
          <ShareLink url={buildFormUrl(saved._id, 'questionnaire')} />
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
            <Button onClick={reset}>{t('common.createAnother')}</Button>
            <Button variant="secondary" onClick={() => navigate(`/responses/${saved._id}`)}>View Responses</Button>
          </div>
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
      showToggle
    >
      <form onSubmit={handleSubmit} noValidate>
        {hasErrors(errors) && <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>}
        {storeError && <div className="form-alert" role="alert">{storeError}</div>}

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
          <TextField
            type="date"
            label={t('questionnaire.endDate')}
            hint={t('common.optional')}
            value={values.endDate}
            error={errors.endDate}
            onChange={setField('endDate')}
          />
          <Select
            label="Form Type"
            options={[
              { value: 'standard', label: 'Standard Form' },
              { value: 'survey', label: 'Survey (Requires Dashboard)' }
            ]}
            value={values.formType}
            onChange={setField('formType')}
          />
          
          <div className="form-field">
            <label className="form-field__label">Banner Image (Optional)</label>
            <p className="form-field__hint">Max 2MB. JPG, PNG, WebP.</p>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
              <input 
                type="file" 
                accept="image/jpeg,image/png,image/webp" 
                ref={fileInputRef}
                onChange={(e) => setBannerFile(e.target.files[0])}
                style={{ display: 'block' }}
              />
              {bannerFile && (
                <Button 
                  type="button" 
                  variant="danger-ghost" 
                  onClick={() => {
                    setBannerFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }}
                >
                  Clear
                </Button>
              )}
            </div>
            {errors.banner && <p className="form-field__error" role="alert">{errors.banner}</p>}
          </div>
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
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Creating...' : t('questionnaire.submit')}
          </Button>
          <Button variant="ghost" onClick={reset} disabled={isLoading}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
