import { useState } from 'react';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';

export default function App() {
  const [page, setPage] = useState('questionnaire');

  return (
    <>
      <div className="demo-nav">
        <button
          type="button"
          className={page === 'questionnaire' ? 'demo-nav__link--active' : undefined}
          onClick={() => setPage('questionnaire')}
        >
          Questionnaire
        </button>
        <button
          type="button"
          className={page === 'prizeDraw' ? 'demo-nav__link--active' : undefined}
          onClick={() => setPage('prizeDraw')}
        >
          Prize Draw
        </button>
      </div>
      {page === 'questionnaire' ? <CreateQuestionnairePage /> : <CreatePrizeDrawPage />}
    </>
  );
}
