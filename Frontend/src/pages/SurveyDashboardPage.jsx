import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSurveyStore } from '../store/survey.store';
import PageShell from '../components/layout/PageShell';
import Button from '../components/form/Button';
import { useLanguage } from '../i18n/LanguageContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const EMOJI_MAP = {
  very_happy: { label: '😄 Very Happy', color: '#10b981' },
  happy: { label: '🙂 Happy', color: '#84cc16' },
  neutral: { label: '😐 Neutral', color: '#f59e0b' },
  not_happy: { label: '😕 Not Happy', color: '#f97316' },
  very_unhappy: { label: '😞 Very Unhappy', color: '#ef4444' }
};

export default function SurveyDashboardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { dashboardData, isLoading, error, fetchDashboard, clearDashboard } = useSurveyStore();

  useEffect(() => {
    fetchDashboard(id);
    return () => clearDashboard();
  }, [id, fetchDashboard, clearDashboard]);

  if (isLoading) {
    return <PageShell title="Loading Dashboard..." />;
  }

  if (error) {
    return (
      <PageShell title="Dashboard Error">
        <div className="form-alert">{error}</div>
        <Button onClick={() => navigate('/')}>&larr; Back to Forms</Button>
      </PageShell>
    );
  }

  if (!dashboardData) return null;

  return (
    <PageShell title="Survey Dashboard">
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button variant="ghost" onClick={() => navigate('/')}>
          &larr; Back to My Forms
        </Button>
        <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#503996' }}>
          Total Responses: {dashboardData.totalResponses}
        </div>
      </div>

      <div style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
        {dashboardData.questions.map((question) => {
          const chartData = [
            { name: EMOJI_MAP.very_happy.label, count: question.counts.very_happy, color: EMOJI_MAP.very_happy.color },
            { name: EMOJI_MAP.happy.label, count: question.counts.happy, color: EMOJI_MAP.happy.color },
            { name: EMOJI_MAP.neutral.label, count: question.counts.neutral, color: EMOJI_MAP.neutral.color },
            { name: EMOJI_MAP.not_happy.label, count: question.counts.not_happy, color: EMOJI_MAP.not_happy.color },
            { name: EMOJI_MAP.very_unhappy.label, count: question.counts.very_unhappy, color: EMOJI_MAP.very_unhappy.color }
          ];

          return (
            <div key={question.questionId} style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1.5rem', color: '#1f2937' }}>
                {question.questionText}
              </h3>
              <div style={{ height: 300, width: '100%' }}>
                <ResponsiveContainer>
                  <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 60, bottom: 0 }}>
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fill: '#4b5563', fontSize: 13 }} />
                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}
