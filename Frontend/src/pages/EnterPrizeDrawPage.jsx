import { useEffect, useRef, useState } from 'react';
import Button from '../components/form/Button';
import Checkbox from '../components/form/Checkbox';
import FormSection from '../components/form/FormSection';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';
import { usePrizeDrawStore } from '../store/prizeDraw.store';
import InvalidLinkPage from './InvalidLinkPage';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const today = () => new Date().toISOString().slice(0, 10);

const emptyEntry = () => ({ name: '', email: '', phone: '', consent: false });

export default function EnterPrizeDrawPage({ id }) {
  const { t } = useLanguage();
  const [values, setValues] = useState(emptyEntry);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const firstInvalidRef = useRef(null);
  const shouldFocus = useRef(false);

  const { activeItem: form, isLoading, error: storeError, fetchPrizeDrawById, submitEntry, clearError } = usePrizeDrawStore();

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form) return;
    
    const nextErrors = {};

    if (!values.name.trim()) nextErrors.name = t('validation.nameRequired');
    if (!values.email.trim()) nextErrors.email = t('validation.emailRequired');
    else if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = t('validation.emailInvalid');
    if (!values.consent) nextErrors.consent = t('validation.consentRequired');

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      shouldFocus.current = true;
      return;
    }

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      consent: values.consent
    };

    try {
      await submitEntry(id, payload);
      setDone(true);
    } catch (err) {
      // Store handles error
    }
  };

  if (isLoading && !form) {
    return <PageShell title="Loading..."><p>Loading form...</p></PageShell>;
  }

  if (!form) {
    return <InvalidLinkPage />;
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

  const firstErrorField = ['name', 'email', 'consent'].find((field) => errors[field]);

  return (
    <PageShell title={form.title} subtitle={form.description || undefined}>
      <form onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">{t('validation.formHasErrors')}</div>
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

        <div className="form-actions">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Entering...' : t('respond.enterSubmit')}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
