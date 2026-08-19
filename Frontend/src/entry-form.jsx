import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { LanguageProvider } from './i18n/LanguageContext';
import { BrowserRouter } from 'react-router-dom';
import EnterPrizeDrawPage from './pages/EnterPrizeDrawPage';
import InvalidLinkPage from './pages/InvalidLinkPage';
import RespondQuestionnairePage from './pages/RespondQuestionnairePage';

const params = new URLSearchParams(window.location.search);
const id = params.get('id');
const type = params.get('type');

function PublicForm() {
  if (!id || !type) return <InvalidLinkPage />;
  if (type === 'questionnaire') return <RespondQuestionnairePage id={id} />;
  if (type === 'prizeDraw') return <EnterPrizeDrawPage id={id} />;
  return <InvalidLinkPage />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <PublicForm />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
);
