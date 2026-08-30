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

const newQuestion = (type = 'short') => ({
  id: crypto.randomUUID(),
  text: '',
  type,
  // Required by default; the editor offers an "Optional" tick to opt out.
  isRequired: true,
  options: [],
});

const emptyForm = () => ({ title: '', description: '', endDate: '', formType: 'standard', questions: [newQuestion()] });

/** Turns a saved questionnaire into the shape this editor works in. */
const formFromApi = (data) => ({
  title: data.title || '',
  description: data.description || '',
  endDate: data.endDate ? new Date(data.endDate).toISOString().slice(0, 10) : '',
  formType: data.formType || 'standard',
  questions: (data.questions || []).map((question) => ({
    id: question._id || crypto.randomUUID(),
    text: question.text || '',
    type: question.type || 'short',
    isRequired: Boolean(question.isRequired),
    options: (question.options || []).map((value) => ({ id: crypto.randomUUID(), value })),
  })),
});

import { useNavigate, useParams } from 'react-router-dom';

export default function CreateQuestionnairePage() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = Boolean(editId);
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyForm);
  const [bannerFile, setBannerFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [bannerError, setBannerError] = useState(null);
  // How many people have already answered, so the warning can say so before
  // a question is renamed out from under their stored answers.
  const [replyCount, setReplyCount] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  // Set when switching to Survey rewrote existing question types, so the
  // change is announced rather than happening silently.
  const [converted, setConverted] = useState(false);
  const firstInvalidRef = useRef(null);
  const fileInputRef = useRef(null);
  const shouldFocus = useRef(false);

  const {
    createQuestionnaire,
    updateQuestionnaire,
    fetchQuestionnaireById,
    listResponses,
    uploadBanner,
    isLoading,
    error: storeError,
    clearError,
  } = useQuestionnaireStore();

  // Editing: pull the saved form in and fill the editor with it.
  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchQuestionnaireById(editId);
        if (!cancelled) setValues(formFromApi(data));
        const page = await listResponses(editId, { page: 1, limit: 1 }).catch(() => null);
        if (!cancelled && page) setReplyCount(page.total || 0);
      } catch {
        if (!cancelled) setLoadFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [isEditing, editId, fetchQuestionnaireById, listResponses]);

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

  const isSurvey = values.formType === 'survey';

  const addQuestion = () => {
    setValues((current) => ({
      ...current,
      questions: [...current.questions, newQuestion(current.formType === 'survey' ? 'scale' : 'short')],
    }));
  };

  // Switching to Survey converts what is already there rather than leaving the
  // form in a state the server will reject on save. The wording is kept.
  const handleFormTypeChange = (event) => {
    const formType = event.target.value;
    setConverted(false);
    setValues((current) => {
      if (formType !== 'survey') return { ...current, formType };
      const needsConverting = current.questions.some((question) => question.type !== 'scale');
      if (needsConverting) setConverted(true);
      return {
        ...current,
        formType,
        questions: current.questions.map((question) =>
          question.type === 'scale' ? question : { ...question, type: 'scale', options: [] },
        ),
      };
    });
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
      const data = isEditing
        ? await updateQuestionnaire(editId, payload)
        : await createQuestionnaire(payload);
      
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
    if (isEditing) {
      navigate(`/form/questionnaire/${editId}`);
      return;
    }
    setValues(emptyForm());
    setBannerFile(null);
    setErrors({});
    setBannerError(null);
    setSaved(null);
    clearError();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loadFailed) {
    return (
      <PageShell title={t('questionnaire.editTitle')} showToggle>
        <div className="form-alert" role="alert">{storeError || t('overview.loadFailed')}</div>
        <div style={{ marginTop: '1rem' }}>
          <Button onClick={() => navigate('/')}>{t('overview.back')}</Button>
        </div>
      </PageShell>
    );
  }

  if (saved) {
    return (
      <PageShell title={isEditing ? t('questionnaire.editTitle') : t('questionnaire.pageTitle')} showToggle>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">
            {isEditing ? t('questionnaire.savedTitle') : t('questionnaire.successTitle')}
          </h2>
          <p className="success__body">
            {isEditing
              ? t('questionnaire.savedBody', { title: saved.title })
              : t('questionnaire.successBody', { title: saved.title, count: saved.questions.length })}
          </p>
          {bannerError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '1rem', backgroundColor: '#fff3cd', color: '#856404', borderColor: '#ffeeba' }}>
              <strong>Warning:</strong> {bannerError}
            </div>
          )}
          <ShareLink url={buildFormUrl(saved._id, 'questionnaire')} />
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
            {isEditing ? (
              <Button onClick={() => navigate(`/form/questionnaire/${saved._id}`)}>
                {t('overview.backToForm')}
              </Button>
            ) : (
              <Button onClick={reset}>{t('common.createAnother')}</Button>
            )}
            <Button variant="secondary" onClick={() => navigate(`/responses/${saved._id}`)}>
              {t('formsList.viewResponses')}
            </Button>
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
      title={isEditing ? t('questionnaire.editTitle') : t('questionnaire.pageTitle')}
      subtitle={isEditing ? t('questionnaire.editSubtitle') : t('questionnaire.pageSubtitle')}
      showToggle
    >
      {isEditing && (
        <div style={{ marginBottom: '1.5rem' }}>
          <Button variant="ghost" onClick={() => navigate(`/form/questionnaire/${editId}`)}>
            {t('overview.backToForm')}
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {hasErrors(errors) && <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>}
        {storeError && <div className="form-alert" role="alert">{storeError}</div>}

        {isEditing && replyCount > 0 && (
          <div className="notice" role="status" style={{ marginBottom: '1.5rem' }}>
            <h2 className="notice__title">{t('questionnaire.editWarnTitle', { count: replyCount })}</h2>
            <p className="notice__body">{t('questionnaire.editWarnBody')}</p>
          </div>
        )}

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
            hint={isSurvey ? t('questionnaire.scaleOnlyHint') : undefined}
            value={values.formType}
            onChange={handleFormTypeChange}
          />
          
          <div className="form-field">
            <label className="form-field__label">Banner Image (Optional)</label>
            <p className="form-field__hint">Max 2MB. JPG, PNG, WebP.</p>
            <div className="file-field">
              <input
                className="file-field__input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                ref={fileInputRef}
                onChange={(e) => setBannerFile(e.target.files[0])}
              />
              {bannerFile && (
                <Button
                  type="button"
                  variant="danger-ghost"
                  onClick={() => {
                    setBannerFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
            {errors.banner && <p className="form-field__error" role="alert">{errors.banner}</p>}
          </div>
        </FormSection>

        {converted && (
          <div className="notice" role="status" style={{ marginBottom: '1.5rem' }}>
            <h2 className="notice__title">{t('questionnaire.convertedTitle')}</h2>
            <p className="notice__body">{t('questionnaire.convertedBody')}</p>
          </div>
        )}

        <FormSection
          title={t('questionnaire.questionsSection')}
          description={isSurvey ? t('questionnaire.scaleOnlyHint') : t('questionnaire.questionsHint')}
          icon="list"
        >
          {values.questions.map((question, index) => (
            <QuestionEditor
              key={question.id}
              question={question}
              index={index}
              errors={errors.questions?.[question.id]}
              canRemove={values.questions.length > 1}
              onChange={updateQuestion}
              onRemove={() => removeQuestion(question.id)}
              scaleOnly={isSurvey}
              firstInvalidRef={question.id === firstInvalidQuestionId ? firstInvalidRef : undefined}
            />
          ))}
          <Button variant="secondary" onClick={addQuestion}>
            {t('questionnaire.addQuestion')}
          </Button>
        </FormSection>

        <div className="form-actions">
          <Button type="submit" disabled={isLoading}>
            {isLoading
              ? t('common.saving')
              : isEditing
                ? t('questionnaire.saveChanges')
                : t('questionnaire.submit')}
          </Button>
          <Button variant="ghost" onClick={reset} disabled={isLoading}>
            {isEditing ? t('common.discard') : t('common.cancel')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
