import { useCallback, useEffect, useState } from 'react';
import Button from '../components/form/Button';
import PageShell from '../components/layout/PageShell';
import { useFormsStore } from '../store/forms.store';
import { useLanguage } from '../i18n/LanguageContext';
import { useNavigate } from 'react-router-dom';

const cell = { padding: '0.75rem' };
const headCell = { textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' };

export default function FormsListPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [notice, setNotice] = useState('');

  const {
    formsData,
    deletedData,
    isLoading,
    error,
    listForms,
    listDeletedForms,
    restoreForm,
  } = useFormsStore();

  const refresh = useCallback(async () => {
    await Promise.all([listForms({ page, limit: 10 }), listDeletedForms()]);
  }, [page, listForms, listDeletedForms]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Each row opens the form's own screen, where editing, responses, the share
  // link and deleting all live. Keeping the row to title and meta is what lets
  // it stay a single line.
  const openForm = (form) => navigate(`/form/${form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire'}/${form._id}`);

  const rowProps = (form) => ({
    onClick: () => openForm(form),
    onKeyDown: (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openForm(form);
      }
    },
    role: 'button',
    tabIndex: 0,
    'aria-label': t('formsList.openForm', { title: form.title }),
    className: 'forms-row',
    style: { borderBottom: '1px solid #ddd', cursor: 'pointer' },
  });

  const handleRestore = async (event, form) => {
    event.stopPropagation();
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

  if (error && !formsData) {
    return <PageShell title={t('formsList.error')}><div className="form-alert">{error}</div></PageShell>;
  }

  const deletedItems = deletedData?.items || [];
  const retentionDays = deletedData?.retentionDays ?? 14;

  return (
    <PageShell title={t('formsList.title')} showToggle>
      <style>{`
        .forms-row:hover { background: rgba(80, 57, 150, .045); }
        .forms-row:focus-visible { outline: 2px solid #503996; outline-offset: -2px; }
        .forms-row .chevron { color: #9a93b0; font-size: 1.15rem; line-height: 1; }
      `}</style>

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
                    <tr key={form._id + form.formType} {...rowProps(form)}>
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
                    <th style={headCell} aria-label={t('formsList.tableActions')}></th>
                  </tr>
                </thead>
                <tbody>
                  {formsData?.items?.map((form) => (
                    <tr key={form._id + form.formType} {...rowProps(form)}>
                      <td style={{ ...cell, fontWeight: 'bold' }}>{form.title}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{typeLabel(form)}</td>
                      <td style={{ ...cell, textTransform: 'capitalize' }}>{form.status}</td>
                      <td style={cell}>{new Date(form.createdAt).toLocaleDateString()}</td>
                      <td style={cell}>
                        {form.endDate ? new Date(form.endDate).toLocaleDateString() : '-'}
                      </td>
                      <td style={{ ...cell, textAlign: 'right' }}>
                        <span className="chevron" aria-hidden="true">›</span>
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
