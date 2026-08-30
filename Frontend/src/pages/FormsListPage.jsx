import { useCallback, useEffect, useState } from 'react';
import Button from '../components/form/Button';
import PageShell from '../components/layout/PageShell';
import { useFormsStore } from '../store/forms.store';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl } from '../utils/formLink';
import { useNavigate } from 'react-router-dom';

const cell = { padding: '0.75rem' };
const headCell = { textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' };

export default function FormsListPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [pendingDeleteForm, setPendingDeleteForm] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const refresh = useCallback(async () => {
    try {
      await Promise.all([listForms({ page, limit: 10 }), listDeletedForms().catch(() => {})]);
    } catch {
      // Errors captured in store
    }
  }, [page, listForms, listDeletedForms]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCopyLink = (event, form) => {
    event.stopPropagation();
    const type = form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire';
    const url = buildFormUrl(form._id, type);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form._id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleDelete = async () => {
    if (!pendingDeleteForm) return;
    setDeleting(true);
    try {
      await deleteForm(pendingDeleteForm._id, pendingDeleteForm.formType);
      setNotice(t('formsList.deleted', { title: pendingDeleteForm.title }));
      setPendingDeleteForm(null);
      await refresh();
    } catch {
      // Store error displayed
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (event, form) => {
    event.stopPropagation();
    try {
      await restoreForm(form._id, form.formType);
      setNotice(t('formsList.restored', { title: form.title }));
      await refresh();
    } catch {
      // The store holds the message
    }
  };

  const typeLabel = (form) =>
    form.formType === 'prizeDraw'
      ? t('formsList.typePrizeDraw')
      : form.formType === 'survey'
        ? 'Survey'
        : t('formsList.typeQuestionnaire');

  const deletedItems = deletedData?.items || [];
  const retentionDays = deletedData?.retentionDays ?? 14;

  return (
    <PageShell title={t('formsList.title')} showToggle>
      {notice && (
        <div className="form-alert" role="status" style={{ marginBottom: '1.5rem' }}>
          {notice}
        </div>
      )}
      {error && (
        <div className="form-alert" role="alert" style={{ marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <Button onClick={() => navigate('/questionnaire')} icon="plus">
          {t('formsList.createQuestionnaire')}
        </Button>
        <Button onClick={() => navigate('/prize-draw')} variant="secondary" icon="plus">
          {t('formsList.createPrizeDraw')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setShowDeleted((open) => !open);
            setNotice('');
          }}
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
                      <td style={cell}>
                        <Button
                          variant="ghost"
                          style={{ padding: '0.25rem 0.5rem' }}
                          onClick={(event) => handleRestore(event, form)}
                        >
                          {t('formsList.restore')}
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
                      <td style={{ ...cell, fontWeight: 'bold' }}>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/form/${form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire'}/${form._id}`)
                          }
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            font: 'inherit',
                            fontWeight: 'bold',
                            color: '#503996',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            textAlign: 'left',
                          }}
                        >
                          {form.title}
                        </button>
                      </td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{typeLabel(form)}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{form.status}</td>
                      <td style={cell}>{new Date(form.createdAt).toLocaleDateString()}</td>
                      <td style={cell}>
                        {form.endDate ? new Date(form.endDate).toLocaleDateString() : '-'}
                      </td>
                      <td style={{ ...cell, display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <Button
                          variant="ghost"
                          onClick={(event) => handleCopyLink(event, form)}
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        >
                          {copiedId === form._id ? t('formsList.copied') : t('formsList.copyLink')}
                        </Button>

                        {form.formType === 'survey' ? (
                          <Button
                            variant="ghost"
                            onClick={() => navigate(`/survey-dashboard/${form._id}`)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                          >
                            Survey Dashboard
                          </Button>
                        ) : form.formType === 'prizeDraw' ? (
                          <Button
                            variant="primary"
                            onClick={() => navigate(`/prize-dashboard/${form._id}`)}
                            style={{ padding: '0.25rem 0.6rem', fontSize: '0.85rem' }}
                          >
                            {t('formsList.viewEntries')}
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            onClick={() => navigate(`/responses/${form._id}`)}
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                          >
                            {t('formsList.viewResponses')}
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          onClick={() =>
                            navigate(`/form/${form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire'}/${form._id}`)
                          }
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                        >
                          {t('overview.details') || 'Manage'}
                        </Button>

                        <Button
                          variant="danger-ghost"
                          onClick={() => setPendingDeleteForm(form)}
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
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

      {/* Delete Confirmation Modal */}
      {pendingDeleteForm && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-form-title">
          <div className="modal__panel">
            <h3 className="modal__title" id="delete-form-title">
              {t('formsList.deleteTitle', { title: pendingDeleteForm.title })}
            </h3>
            <p className="modal__body">{t('formsList.deleteBody', { days: retentionDays })}</p>
            <div className="modal__actions">
              <Button variant="ghost" onClick={() => setPendingDeleteForm(null)} disabled={deleting}>
                {t('formsList.deleteCancel')}
              </Button>
              <Button variant="danger-ghost" onClick={handleDelete} disabled={deleting}>
                {deleting ? t('formsList.delete') + '...' : t('formsList.deleteConfirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}

