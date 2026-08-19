import { useState } from 'react';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';

export default function App() {
  const [page, setPage] = useState('questionnaire');

  return page === 'questionnaire' ? (
    <CreateQuestionnairePage onNavigate={setPage} />
  ) : (
    <CreatePrizeDrawPage onNavigate={setPage} />
  );
}
