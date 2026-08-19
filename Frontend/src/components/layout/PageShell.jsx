import logo from '../../assets/iscore-logo.png';
import { useLanguage } from '../../i18n/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import PageToggle from './PageToggle';
import { Link } from 'react-router-dom';

export default function PageShell({ title, subtitle, showToggle, children }) {
  const { t } = useLanguage();

  return (
    <div className="shell">
      <header className="shell__header">
        {/* Locked to LTR so the logo and language switcher keep their positions in Arabic. */}
        <div className="shell__header-inner">
          <Link to="/" style={{ display: 'block', outline: 'none' }}>
            <img className="brand__logo" src={logo} alt={t('common.brand')} />
          </Link>
          <LanguageSwitcher />
        </div>
      </header>
      <div className="shell__hero">
        {/* Oversized logo "i" glyphs drifting behind the title. */}
        <span className="hero-glyph hero-glyph--1" aria-hidden="true" />
        <span className="hero-glyph hero-glyph--2" aria-hidden="true" />
        <span className="hero-glyph hero-glyph--3" aria-hidden="true" />
        <svg className="shell__wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,45 C240,95 480,5 720,32 C960,60 1200,12 1440,50 L1440,90 L0,90 Z" fill="currentColor" />
        </svg>
        <div className="shell__hero-inner">
          {showToggle && <PageToggle />}
          <h1 className="shell__page-title">{title}</h1>
          {subtitle && <p className="shell__page-subtitle">{subtitle}</p>}
        </div>
      </div>
      <main className="shell__main">{children}</main>
    </div>
  );
}
