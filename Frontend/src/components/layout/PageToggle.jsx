import { useLanguage } from '../../i18n/LanguageContext';
import { NavLink } from 'react-router-dom';

const PAGES = [
  { path: '/', labelKey: 'common.navForms' },
  { path: '/questionnaire', labelKey: 'common.navQuestionnaire' },
  { path: '/prize-draw', labelKey: 'common.navPrizeDraw' },
];

export default function PageToggle() {
  const { t } = useLanguage();

  return (
    <nav 
      className="flex flex-row gap-1 bg-white/15 border border-white/30 rounded-full p-1 max-w-[550px] mb-8 backdrop-blur-md" 
      aria-label={t('common.formType')}
    >
      {PAGES.map((page) => (
        <NavLink
          key={page.path}
          to={page.path}
          className={({ isActive }) => 
            `flex-1 text-center py-2 px-4 rounded-full text-sm font-medium transition-colors duration-200 ${
              isActive 
                ? 'bg-white text-[#503996] font-bold shadow-md' 
                : 'text-white/90 hover:bg-white/15 hover:text-white'
            }`
          }
        >
          {t(page.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
