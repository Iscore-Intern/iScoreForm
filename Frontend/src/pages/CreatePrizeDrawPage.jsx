import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import DateField from '../components/form/DateField';
import FormSection from '../components/form/FormSection';
import Select from '../components/form/Select';
import TextArea from '../components/form/TextArea';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import ShareLink from '../components/ShareLink';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl } from '../utils/formLink';
import { DESCRIPTION_MAX, TITLE_MAX, hasErrors, validatePrizeDraw } from '../utils/validation';
import { usePrizeDrawStore } from '../store/prizeDraw.store';
import { useQuestionnaireStore } from '../store/questionnaire.store';

const emptyForm = () => ({
  title: '',
  description: '',
  prizeDetails: '',
  entryMethod: 'automatic',
  questionnaireId: '',
  winnerCount: '1',
  startDate: '',
  endDate: '',
});

import { useNavigate } from 'react-router-dom';

export default function CreatePrizeDrawPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);

  const { createPrizeDraw, isLoading, error: storeError, clearError } = usePrizeDrawStore();
  const { questionnairesData, listQuestionnaires } = useQuestionnaireStore();

  const requiresQuestionnaire = values.entryMethod === 'questionnaire';

  // The picker only has to be populated once the creator gates the draw.
  useEffect(() => {
    if (requiresQuestionnaire && !questionnairesData) {
      listQuestionnaires({ page: 1, limit: 100 }).catch(() => {});
    }
  }, [requiresQuestionnaire, questionnairesData, listQuestionnaires]);

  useEffect(() => {
    if (shouldFocus.current && firstInvalidRef.current) {
      firstInvalidRef.current.focus();
      shouldFocus.current = false;
    }
  });

  const setField = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    clearError();
    const nextErrors = validatePrizeDraw(values, t);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      shouldFocus.current = true;
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      prizeDetails: values.prizeDetails.trim(),
      entryMethod: values.entryMethod,
      questionnaireId: requiresQuestionnaire ? values.questionnaireId : null,
      winnerCount: Number(values.winnerCount),
      startDate: values.startDate,
      endDate: values.endDate,
    };

    try {
      const data = await createPrizeDraw(payload);
      setSaved(data);
    } catch (err) {
      // Store handles error state
    }
  };

  const reset = () => {
    setValues(emptyForm());
    setErrors({});
    setSaved(null);
    clearError();
  };

  if (saved) {
    return (
      <PageShell title={t('prizeDraw.pageTitle')} showToggle>
        <div className="success">
          <div className="success__badge" aria-hidden="true">✓</div>
          <h2 className="success__title">{t('prizeDraw.successTitle')}</h2>
          <p className="success__body">
            {t('prizeDraw.successBody', {
              title: saved.title,
              start: new Date(saved.startDate).toLocaleDateString(),
              end: new Date(saved.endDate).toLocaleDateString(),
            })}
          </p>
          <ShareLink url={buildFormUrl(saved._id, 'prizeDraw')} />
          <Button onClick={reset}>{t('common.createAnother')}</Button>
        </div>
      </PageShell>
    );
  }

  const entryMethods = [
    { value: 'automatic', label: t('prizeDraw.methods.automatic') },
    { value: 'questionnaire', label: t('prizeDraw.methods.questionnaire') },
  ];

  const questionnaireOptions = [
    { value: '', label: t('prizeDraw.chooseQuestionnairePlaceholder') },
    ...(questionnairesData?.items || []).map((questionnaire) => ({
      value: questionnaire._id,
      label: questionnaire.title,
    })),
  ];

  const firstErrorField = [
    'title',
    'prizeDetails',
    'winnerCount',
    'questionnaireId',
    'startDate',
    'endDate',
  ].find(
    (field) => errors[field],
  );

  return (
    <PageShell
      title={t('prizeDraw.pageTitle')}
      subtitle={t('prizeDraw.pageSubtitle')}
      showToggle
    >
      <form onSubmit={handleSubmit} noValidate>
        {hasErrors(errors) && <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>}
        {storeError && <div className="form-alert" role="alert">{storeError}</div>}

        <FormSection title={t('prizeDraw.basicSection')} icon="document">
          <TextField
            ref={firstErrorField === 'title' ? firstInvalidRef : undefined}
            label={t('prizeDraw.title')}
            placeholder={t('prizeDraw.titlePlaceholder')}
            maxLength={TITLE_MAX}
            value={values.title}
            error={errors.title}
            onChange={setField('title')}
          />
          <TextArea
            label={t('prizeDraw.description')}
            hint={t('common.optional')}
            placeholder={t('prizeDraw.descriptionPlaceholder')}
            maxLength={DESCRIPTION_MAX}
            value={values.description}
            error={errors.description}
            onChange={setField('description')}
          />
        </FormSection>

        <FormSection title={t('prizeDraw.prizeSection')} icon="gift">
          <TextArea
            ref={firstErrorField === 'prizeDetails' ? firstInvalidRef : undefined}
            label={t('prizeDraw.prizeDetails')}
            placeholder={t('prizeDraw.prizeDetailsPlaceholder')}
            maxLength={DESCRIPTION_MAX}
            value={values.prizeDetails}
            error={errors.prizeDetails}
            onChange={setField('prizeDetails')}
          />
          <TextField
            ref={firstErrorField === 'winnerCount' ? firstInvalidRef : undefined}
            label={t('prizeDraw.winnerCount')}
            hint={t('prizeDraw.winnerCountHint')}
            type="number"
            min="1"
            max="50"
            value={values.winnerCount}
            error={errors.winnerCount}
            onChange={setField('winnerCount')}
          />
          <Select
            label={t('prizeDraw.entryMethod')}
            hint={t('prizeDraw.entryMethodHint')}
            options={entryMethods}
            value={values.entryMethod}
            onChange={setField('entryMethod')}
          />
          {requiresQuestionnaire && (
            <Select
              ref={firstErrorField === 'questionnaireId' ? firstInvalidRef : undefined}
              label={t('prizeDraw.chooseQuestionnaire')}
              hint={t('prizeDraw.chooseQuestionnaireHint')}
              options={questionnaireOptions}
              value={values.questionnaireId}
              error={errors.questionnaireId}
              onChange={setField('questionnaireId')}
            />
          )}
        </FormSection>

        <FormSection title={t('prizeDraw.scheduleSection')} icon="calendar">
          <DateField
            ref={firstErrorField === 'startDate' ? firstInvalidRef : undefined}
            label={t('prizeDraw.startDate')}
            value={values.startDate}
            error={errors.startDate}
            onChange={setField('startDate')}
          />
          <DateField
            ref={firstErrorField === 'endDate' ? firstInvalidRef : undefined}
            label={t('prizeDraw.endDate')}
            value={values.endDate}
            error={errors.endDate}
            onChange={setField('endDate')}
          />
        </FormSection>

        <div className="form-actions">
          <Button type="submit" disabled={isLoading}>{t('prizeDraw.submit')}</Button>
          <Button variant="ghost" onClick={reset}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
