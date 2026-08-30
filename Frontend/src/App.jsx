import { Routes, Route } from 'react-router-dom';
import CreatePrizeDrawPage from './pages/CreatePrizeDrawPage';
import CreateQuestionnairePage from './pages/CreateQuestionnairePage';
import FormOverviewPage from './pages/FormOverviewPage';
import PrizeDrawDashboardPage from './pages/PrizeDrawDashboardPage';
import ResponsesListPage from './pages/ResponsesListPage';
import FormsListPage from './pages/FormsListPage';
import SurveyDashboardPage from './pages/SurveyDashboardPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<FormsListPage />} />
      <Route path="/questionnaire" element={<CreateQuestionnairePage />} />
      {/* Same editor, loaded with an existing form. */}
      <Route path="/questionnaire/:id/edit" element={<CreateQuestionnairePage />} />
      <Route path="/prize-draw" element={<CreatePrizeDrawPage />} />
      <Route path="/prize-draw/:id/edit" element={<CreatePrizeDrawPage />} />
      {/* Where a row in My Forms goes: one screen per form. */}
      <Route path="/form/:formType/:id" element={<FormOverviewPage />} />
      <Route path="/responses/:id" element={<ResponsesListPage />} />
      <Route path="/survey-dashboard/:id" element={<SurveyDashboardPage />} />
      <Route path="/prize-dashboard/:id" element={<PrizeDrawDashboardPage />} />
    </Routes>
  );
}
