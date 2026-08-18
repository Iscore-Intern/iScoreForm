import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { LanguageProvider } from './i18n/LanguageContext';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <CreatePrizeDrawPage />
    </LanguageProvider>
  </StrictMode>,
);
