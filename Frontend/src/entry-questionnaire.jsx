import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { LanguageProvider } from './i18n/LanguageContext';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <CreateQuestionnairePage />
    </LanguageProvider>
  </StrictMode>,
);
