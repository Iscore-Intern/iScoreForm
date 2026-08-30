import { useCallback, useEffect, useState } from 'react';
import Button from '../components/form/Button';
import PageShell from '../components/layout/PageShell';
import { useFormsStore } from '../store/forms.store';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl } from '../utils/formLink';
import { useNavigate } from 'react-router-dom';

const cell = { padding: '0.75rem' };
const headCell = { textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' };
const actionButton = { padding: '0.25rem 0.5rem' };

export default function FormsListPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState(null);
  // The form awaiting delete confirmation, so nothing is removed on one click.
  const [pendingDelete, setPendingDelete] = useState(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [notice, setNotice] = useState('');

  const {
    formsData,
    deletedData,
    isLoading,
    error,
    listForms,
    listDeletedForms,
    deleteForm,
    restoreForm,
  } = useFormsStore();

  // Both lists are refreshed together: deleting or restoring moves a form from
  // one to the other, so a stale count in the toggle would be misleading.
  const refresh = useCallback(async () => {
    await Promise.all([listForms({ page, limit: 10 }), listDeletedForms()]);
  }, [page, listForms, listDeletedForms]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCopyLink = (form) => {
    const type = form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire';
    const url = buildFormUrl(form._id, type);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form._id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleDelete = async () => {
    const form = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteForm(form._id, form.formType);
      setNotice(t('formsList.deleted', { title: form.title }));
      await refresh();
    } catch {
      // The store holds the message; the alert below shows it.
    }
  };

  const handleRestore = async (form) => {
    try {
      await restoreForm(form._id, form.formType);
      setNotice(t('formsList.restored', { title: form.title }));
      await refresh();
    } catch {
      // The store holds the message; the alert below shows it.
    }
  };

  const typeLabel = (form) =>
    form.formType === 'prizeDraw'
      ? t('formsList.typePrizeDraw')
      : form.formType === 'survey'
        ? 'Survey'
        : t('formsList.typeQuestionnaire');

  const openDashboard = (form) => {
    if (form.formType === 'survey') navigate(`/survey-dashboard/${form._id}`);
    else if (form.formType === 'prizeDraw') navigate(`/prize-dashboard/${form._id}`);
    else navigate(`/responses/${form._id}`);
  };

  const dashboardLabel = (form) =>
    form.formType === 'survey'
      ? 'Survey Dashboard'
      : form.formType === 'prizeDraw'
        ? t('formsList.viewEntries')
        : t('formsList.viewResponses');

  if (error && !formsData) {
    return <PageShell title={t('formsList.error')}><div className="form-alert">{error}</div></PageShell>;
  }

  const deletedItems = deletedData?.items || [];
  const retentionDays = deletedData?.retentionDays ?? 14;

  return (
    <PageShell title={t('formsList.title')} showToggle>
      {pendingDelete && (
        <div className="notice" style={{ marginBottom: '1.5rem' }}>
          <h2 className="notice__title">{t('formsList.deleteTitle', { title: pendingDelete.title })}</h2>
          <p className="notice__body">{t('formsList.deleteBody', { days: retentionDays })}</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <Button onClick={handleDelete}>{t('formsList.deleteConfirm')}</Button>
            <Button variant="secondary" onClick={() => setPendingDelete(null)}>
              {t('formsList.deleteCancel')}
            </Button>
          </div>
        </div>
      )}

      {notice && <div className="form-alert" role="status" style={{ marginBottom: '1.5rem' }}>{notice}</div>}
      {error && <div className="form-alert" role="alert" style={{ marginBottom: '1.5rem' }}>{error}</div>}

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <Button onClick={() => navigate('/questionnaire')} icon="plus">
          {t('formsList.createQuestionnaire')}
        </Button>
        <Button onClick={() => navigate('/prize-draw')} variant="secondary" icon="plus">
          {t('formsList.createPrizeDraw')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => { setShowDeleted((open) => !open); setNotice(''); }}
        >
          {showDeleted
            ? t('formsList.hideDeleted')
            : t('formsList.showDeleted', { count: deletedItems.length })}
        </Button>
      </div>

      {showDeleted ? (
        <>
          <h2 style={{ marginBottom: '0.5rem' }}>{t('formsList.deletedTitle')}</h2>
          <p style={{ marginBottom: '1.5rem', opacity: 0.75 }}>
            {t('formsList.deletedHint', { days: retentionDays })}
          </p>
          <div className="responses-table-wrapper" style={{ overflowX: 'auto' }}>
            {deletedItems.length === 0 ? (
              <p>{t('formsList.noDeleted')}</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #ddd' }}>
                    <th style={cell}>{t('formsList.tableTitle')}</th>
                    <th style={cell}>{t('formsList.tableType')}</th>
                    <th style={headCell}>{t('formsList.tableDeletedOn')}</th>
                    <th style={headCell}>{t('formsList.tableTimeLeft')}</th>
                    <th style={headCell}>{t('formsList.tableActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedItems.map((form) => (
                    <tr key={form._id + form.formType} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ ...cell, fontWeight: 'bold' }}>{form.title}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{typeLabel(form)}</td>
                      <td style={cell}>{new Date(form.deletedAt).toLocaleDateString()}</td>
                      <td style={cell}>
                        {form.daysLeft <= 1
                          ? t('formsList.lastDay')
                          : t('formsList.daysLeft', { count: form.daysLeft })}
                      </td>
                      <td style={{ ...cell, display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <Button variant="ghost" style={actionButton} onClick={() => handleRestore(form)}>
                          {t('formsList.restore')}
                        </Button>
                        {/* Still readable while it sits here, which is the point
                            of the retention window. */}
                        <Button variant="ghost" style={actionButton} onClick={() => openDashboard(form)}>
                          {dashboardLabel(form)}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="responses-table-wrapper" style={{ overflowX: 'auto' }}>
            {isLoading && !formsData ? (
              <p>{t('formsList.loading')}</p>
            ) : formsData?.items?.length === 0 ? (
              <p>{t('formsList.noForms')}</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #ddd' }}>
                    <th style={cell}>{t('formsList.tableTitle')}</th>
                    <th style={cell}>{t('formsList.tableType')}</th>
                    <th style={headCell}>{t('formsList.tableStatus')}</th>
                    <th style={headCell}>{t('formsList.tableDate')}</th>
                    <th style={headCell}>{t('formsList.tableEndDate')}</th>
                    <th style={headCell}>{t('formsList.tableActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {formsData?.items?.map((form) => (
                    <tr key={form._id + form.formType} style={{ borderBottom: '1px solid #ddd' }}>
                      <td style={{ ...cell, fontWeight: 'bold' }}>{form.title}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{typeLabel(form)}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{form.status}</td>
                      <td style={cell}>{new Date(form.createdAt).toLocaleDateString()}</td>
                      <td style={cell}>
                        {form.endDate ? new Date(form.endDate).toLocaleDateString() : '-'}
                      </td>
                      <td style={{ ...cell, display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <Button variant="ghost" style={actionButton} onClick={() => handleCopyLink(form)}>
                          {copiedId === form._id ? t('formsList.copied') : t('formsList.copyLink')}
                        </Button>
                        <Button variant="ghost" style={actionButton} onClick={() => openDashboard(form)}>
                          {dashboardLabel(form)}
                        </Button>
                        <Button
                          variant="ghost"
                          style={actionButton}
                          onClick={() => { setPendingDelete(form); setNotice(''); }}
                        >
                          {t('formsList.delete')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {formsData && formsData.totalPages > 1 && (
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '2rem' }}>
              <Button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                {t('formsList.previous')}
              </Button>
              <span>
                {t('formsList.pageInfo', {
                  page: formsData.page,
                  totalPages: formsData.totalPages || Math.ceil(formsData.total / formsData.limit),
                })}
              </span>
              <Button
                disabled={page >= Math.ceil(formsData.total / formsData.limit)}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('formsList.next')}
              </Button>
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
