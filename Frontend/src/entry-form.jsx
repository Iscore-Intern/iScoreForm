import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { LanguageProvider } from './i18n/LanguageContext';
import EnterPrizeDrawPage from './pages/EnterPrizeDrawPage';
import InvalidLinkPage from './pages/InvalidLinkPage';
import RespondQuestionnairePage from './pages/RespondQuestionnairePage';
import { decodeForm } from './utils/formLink';

// Anything that fails the schema falls through to the invalid-link screen.
const form = decodeForm(new URLSearchParams(window.location.search).get('d'));

function PublicForm() {
  if (!form) return <InvalidLinkPage />;
  if (form.kind === 'questionnaire') return <RespondQuestionnairePage form={form} />;
  return <EnterPrizeDrawPage form={form} />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <PublicForm />
    </LanguageProvider>
  </StrictMode>,
);
