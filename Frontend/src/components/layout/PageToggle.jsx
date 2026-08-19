import { useLanguage } from '../../i18n/LanguageContext';

const PAGES = [
  { key: 'questionnaire', href: 'questionnaire.html', labelKey: 'common.navQuestionnaire' },
  { key: 'prizeDraw', href: 'prize-draw.html', labelKey: 'common.navPrizeDraw' },
];

/**
 * Switches between the two builders. Renders real links so the standalone
 * page builds navigate on their own; the dev demo passes `onNavigate` to
 * swap pages in place instead.
 */
export default function PageToggle({ activePage, onNavigate }) {
  const { t } = useLanguage();

  return (
    <nav className="page-toggle" aria-label={t('common.formType')}>
      {PAGES.map((page) => {
        const isActive = page.key === activePage;
        return (
          <a
            key={page.key}
            href={page.href}
            className={`page-toggle__option${isActive ? ' page-toggle__option--active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={
              onNavigate
                ? (event) => {
                    event.preventDefault();
                    onNavigate(page.key);
                  }
                : undefined
            }
          >
            {t(page.labelKey)}
          </a>
        );
      })}
    </nav>
  );
}
