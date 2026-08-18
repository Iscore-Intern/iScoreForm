import { useLanguage } from '../../i18n/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';

export default function PageShell({ title, subtitle, children }) {
  const { t } = useLanguage();

  return (
    <div className="shell">
      <header className="shell__header">
        <div className="shell__header-inner">
          {/* Swap for <img src={logo} alt="iScore" /> once the logo asset is added. */}
          <span className="brand">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">{t('common.brand')}</span>
          </span>
          <LanguageSwitcher />
        </div>
      </header>
      <main className="shell__main">
        <h1 className="shell__page-title">{title}</h1>
        {subtitle && <p className="shell__page-subtitle">{subtitle}</p>}
        {children}
      </main>
    </div>
  );
}
