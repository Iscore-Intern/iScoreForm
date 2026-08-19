import { useLanguage } from '../../i18n/LanguageContext';

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div className="lang-switch" role="group" aria-label={t('common.language')}>
      <button
        type="button"
        className={`lang-switch__option${locale === 'en' ? ' lang-switch__option--active' : ''}`}
        aria-pressed={locale === 'en'}
        onClick={() => setLocale('en')}
      >
        EN
      </button>
      <button
        type="button"
        className={`lang-switch__option${locale === 'ar' ? ' lang-switch__option--active' : ''}`}
        aria-pressed={locale === 'ar'}
        onClick={() => setLocale('ar')}
      >
        {t('common.arabic')}
      </button>
    </div>
  );
}
