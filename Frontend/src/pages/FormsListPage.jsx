import { useEffect, useState } from 'react';
import Button from '../components/form/Button';
import PageShell from '../components/layout/PageShell';
import { useFormsStore } from '../store/forms.store';
import { useLanguage } from '../i18n/LanguageContext';
import { buildFormUrl } from '../utils/formLink';
import { useNavigate } from 'react-router-dom';

export default function FormsListPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState(null);
  
  const { formsData, isLoading, error, listForms } = useFormsStore();

  useEffect(() => {
    listForms({ page, limit: 10 });
  }, [page, listForms]);

  const handleCopyLink = (form) => {
    const type = form.formType === 'prizeDraw' ? 'prizeDraw' : 'questionnaire';
    const url = buildFormUrl(form._id, type);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(form._id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  if (error) {
    return <PageShell title={t('formsList.error')}><div className="form-alert">{error}</div></PageShell>;
  }

  return (
    <PageShell 
      title={t('formsList.title')} 
      showToggle
    >
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <Button onClick={() => navigate('/questionnaire')} icon="plus">
          {t('formsList.createQuestionnaire')}
        </Button>
        <Button onClick={() => navigate('/prize-draw')} variant="secondary" icon="plus">
          {t('formsList.createPrizeDraw')}
        </Button>
      </div>

      <div className="responses-table-wrapper" style={{ overflowX: 'auto' }}>
        {isLoading && !formsData ? (
          <p>{t('formsList.loading')}</p>
        ) : formsData?.items?.length === 0 ? (
          <p>{t('formsList.noForms')}</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '0.75rem' }}>{t('formsList.tableTitle')}</th>
                <th style={{ padding: '0.75rem' }}>{t('formsList.tableType')}</th>
                <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' }}>{t('formsList.tableStatus')}</th>
                <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' }}>{t('formsList.tableDate')}</th>
                <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' }}>{t('formsList.tableEndDate')}</th>
                <th style={{ textAlign: 'left', padding: '0.75rem', borderBottom: '2px solid #eee' }}>{t('formsList.tableActions')}</th>
              </tr>
            </thead>
            <tbody>
              {formsData?.items?.map((form) => (
                <tr key={form._id + form.formType} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{form.title}</td>
                  <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>
                    {form.formType === 'prizeDraw' ? t('formsList.typePrizeDraw') : (form.formType === 'survey' ? 'Survey' : t('formsList.typeQuestionnaire'))}
                  </td>
                  <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>
                    {form.status}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {new Date(form.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    {form.endDate ? new Date(form.endDate).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <Button 
                      variant="ghost" 
                      onClick={() => handleCopyLink(form)}
                      style={{ padding: '0.25rem 0.5rem' }}
                    >
                      {copiedId === form._id ? t('formsList.copied') : t('formsList.copyLink')}
                    </Button>
                    {form.formType === 'survey' ? (
                      <Button 
                        variant="ghost" 
                        onClick={() => navigate(`/survey-dashboard/${form._id}`)}
                        style={{ padding: '0.25rem 0.5rem' }}
                      >
                        Survey Dashboard
                      </Button>
                    ) : form.formType === 'prizeDraw' ? (
                      <Button
                        variant="ghost"
                        onClick={() => navigate(`/prize-dashboard/${form._id}`)}
                        style={{ padding: '0.25rem 0.5rem' }}
                      >
                        {t('formsList.viewEntries')}
                      </Button>
                    ) : (
                      <Button 
                        variant="ghost" 
                        onClick={() => navigate(`/responses/${form._id}`)}
                        style={{ padding: '0.25rem 0.5rem' }}
                      >
                        {t('formsList.viewResponses')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formsData && formsData.totalPages > 1 && (
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '2rem' }}>
          <Button 
            disabled={page === 1} 
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            {t('formsList.previous')}
          </Button>
          <span>{t('formsList.pageInfo', { page: formsData.page, totalPages: formsData.totalPages || Math.ceil(formsData.total / formsData.limit) })}</span>
          <Button 
            disabled={page >= Math.ceil(formsData.total / formsData.limit)} 
            onClick={() => setPage(p => p + 1)}
          >
            {t('formsList.next')}
          </Button>
        </div>
      )}
    </PageShell>
  );
}
