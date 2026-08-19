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

const emptyForm = () => ({
  title: '',
  description: '',
  prizeDetails: '',
  entryMethod: 'automatic',
  startDate: '',
  endDate: '',
});

export default function CreatePrizeDrawPage({ onNavigate }) {
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);

  const { createPrizeDraw, isLoading, error: storeError, clearError } = usePrizeDrawStore();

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
      <PageShell title={t('prizeDraw.pageTitle')} activePage="prizeDraw" onNavigate={onNavigate}>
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
    { value: 'manual', label: t('prizeDraw.methods.manual') },
    { value: 'questionnaire', label: t('prizeDraw.methods.questionnaire') },
  ];

  const firstErrorField = ['title', 'prizeDetails', 'startDate', 'endDate'].find(
    (field) => errors[field],
  );

  return (
    <PageShell
      title={t('prizeDraw.pageTitle')}
      subtitle={t('prizeDraw.pageSubtitle')}
      activePage="prizeDraw"
      onNavigate={onNavigate}
    >
      <form onSubmit={handleSubmit} noValidate>
        {hasErrors(errors) && <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>}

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
          <Select
            label={t('prizeDraw.entryMethod')}
            options={entryMethods}
            value={values.entryMethod}
            onChange={setField('entryMethod')}
          />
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
          <Button type="submit">{t('prizeDraw.submit')}</Button>
          <Button variant="ghost" onClick={reset}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
