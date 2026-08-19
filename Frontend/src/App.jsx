import { Routes, Route } from 'react-router-dom';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';
import ResponsesListPage from './pages/ResponsesListPage';
import FormsListPage from './pages/FormsListPage';
import SurveyDashboardPage from './pages/SurveyDashboardPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<FormsListPage />} />
      <Route path="/questionnaire" element={<CreateQuestionnairePage />} />
      <Route path="/prize-draw" element={<CreatePrizeDrawPage />} />
      <Route path="/responses/:id" element={<ResponsesListPage />} />
      <Route path="/survey-dashboard/:id" element={<SurveyDashboardPage />} />
    </Routes>
  );
}
