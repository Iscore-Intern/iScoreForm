import { useState } from 'react';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';
import ResponsesListPage from './pages/ResponsesListPage';

export default function App() {
  const [page, setPage] = useState('questionnaire');

  if (page.startsWith('responses_')) {
    const id = page.split('_')[1];
    return <ResponsesListPage id={id} onNavigate={setPage} />;
  }

  return page === 'questionnaire' ? (
    <CreateQuestionnairePage onNavigate={setPage} />
  ) : (
    <CreatePrizeDrawPage onNavigate={setPage} />
  );
}
