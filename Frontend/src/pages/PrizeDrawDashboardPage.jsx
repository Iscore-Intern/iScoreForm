import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/form/Button';
import DrawPanel from '../components/DrawPanel';
import TextField from '../components/form/TextField';
import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';
import { usePrizeDrawStore } from '../store/prizeDraw.store';

const PAGE_SIZE = 20;

export default function PrizeDrawDashboardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const {
    activeItem: draw,
    entriesData,
    isLoading,
    error,
    fetchPrizeDrawById,
    listEntries,
    clearEntries,
  } = usePrizeDrawStore();

  useEffect(() => {
    fetchPrizeDrawById(id).catch(() => {});
    return () => clearEntries();
  }, [id, fetchPrizeDrawById, clearEntries]);

  useEffect(() => {
    listEntries(id, { page, limit: PAGE_SIZE, search: appliedSearch || undefined }).catch(() => {});
  }, [id, page, appliedSearch, listEntries]);

  const applySearch = (event) => {
    event.preventDefault();
    setAppliedSearch(search.trim());
    setPage(1);
  };

  const clearSearch = () => {
    setSearch('');
    setAppliedSearch('');
    setPage(1);
  };

  if (error) {
    return (
      <PageShell title={t('prizeDashboard.error')}>
        <div className="form-alert">{error}</div>
        <Button variant="ghost" onClick={() => navigate('/')}>
          {t('prizeDashboard.back')}
        </Button>
      </PageShell>
    );
  }

  const entries = entriesData?.items || [];
  const total = entriesData?.total ?? 0;
  const totalPages = entriesData?.totalPages || Math.ceil(total / PAGE_SIZE) || 1;
  const isGated = draw?.entryMethod === 'questionnaire';

  return (
    <PageShell
      title={draw?.title ? t('prizeDashboard.titleFor', { title: draw.title }) : t('prizeDashboard.title')}
      subtitle={draw?.prizeDetails || undefined}
      showToggle
    >
      <div className="dashboard__bar">
        <Button variant="ghost" onClick={() => navigate('/')}>
          {t('prizeDashboard.back')}
        </Button>
        <div className="dashboard__stat">
          <span className="dashboard__stat-value">{total}</span>
          <span className="dashboard__stat-label">{t('prizeDashboard.totalEntries')}</span>
        </div>
      </div>

      <DrawPanel drawId={id} draw={draw} entryCount={total} />

      {isGated && (
        <p className="dashboard__note">
          {draw?.questionnaire?.title
            ? t('prizeDashboard.gatedBy', { title: draw.questionnaire.title })
            : t('prizeDashboard.gatedGeneric')}
        </p>
      )}

      <form className="dashboard__filters" onSubmit={applySearch}>
        <TextField
          label={t('prizeDashboard.search')}
          placeholder={t('prizeDashboard.searchPlaceholder')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          dir="auto"
        />
        <div className="dashboard__filter-actions">
          <Button type="submit">{t('prizeDashboard.searchSubmit')}</Button>
          <Button type="button" variant="ghost" onClick={clearSearch}>
            {t('prizeDashboard.clear')}
          </Button>
        </div>
      </form>

      <div className="data-table__wrapper">
        {isLoading && !entriesData ? (
          <p>{t('prizeDashboard.loading')}</p>
        ) : entries.length === 0 ? (
          <p>{appliedSearch ? t('prizeDashboard.noMatches') : t('prizeDashboard.noEntries')}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('prizeDashboard.colName')}</th>
                <th>{t('prizeDashboard.colEmployeeId')}</th>
                <th>{t('prizeDashboard.colEmail')}</th>
                <th>{t('prizeDashboard.colPhone')}</th>
                <th>{t('prizeDashboard.colDate')}</th>
                {isGated && <th>{t('prizeDashboard.colQuestionnaire')}</th>}
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry._id}>
                  <td className="data-table__strong" dir="auto">{entry.name}</td>
                  <td dir="auto">{entry.employeeId}</td>
                  <td>{entry.email || '—'}</td>
                  <td>{entry.phone || '—'}</td>
                  <td>{new Date(entry.createdAt).toLocaleDateString()}</td>
                  {isGated && (
                    <td>
                      {entry.questionnaireResponseId
                        ? t('prizeDashboard.answered')
                        : t('prizeDashboard.notAnswered')}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isGated && draw?.questionnaireId && entries.length > 0 && (
        <Button
          variant="secondary"
          onClick={() => navigate(`/responses/${draw.questionnaireId}`)}
        >
          {t('prizeDashboard.viewAnswers')}
        </Button>
      )}

      {totalPages > 1 && (
        <div className="dashboard__pager">
          <Button disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
            {t('formsList.previous')}
          </Button>
          <span>{t('formsList.pageInfo', { page, totalPages })}</span>
          <Button disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>
            {t('formsList.next')}
          </Button>
        </div>
      )}
    </PageShell>
  );
}
