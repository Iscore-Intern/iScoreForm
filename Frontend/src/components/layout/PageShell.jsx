import logo from '../../assets/iscore-logo.png';
import { useLanguage } from '../../i18n/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import PageToggle from './PageToggle';

export default function PageShell({ title, subtitle, activePage, onNavigate, children }) {
  const { t } = useLanguage();

  return (
    <div className="shell">
      <header className="shell__header">
        {/* Locked to LTR so the logo and language switcher keep their positions in Arabic. */}
        <div className="shell__header-inner">
          <img className="brand__logo" src={logo} alt={t('common.brand')} />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="shell__main">
        {activePage && <PageToggle activePage={activePage} onNavigate={onNavigate} />}
        <h1 className="shell__page-title">{title}</h1>
        {subtitle && <p className="shell__page-subtitle">{subtitle}</p>}
        {children}
      </main>
    </div>
  );
}
