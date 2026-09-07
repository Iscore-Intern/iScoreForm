import { useLanguage } from '../../i18n/LanguageContext';

/** No chart for `number` questions — three tiles for min/average/max. */
export default function NumberStats({ question }) {
  const { t } = useLanguage();
  const stats = question.stats || {};

  return (
    <div className="dashboard__bar" style={{ marginBottom: 0 }}>
      <div className="dashboard__stat">
        <span className="dashboard__stat-value">{stats.min ?? '—'}</span>
        <span className="dashboard__stat-label">{t('dashboard.min')}</span>
      </div>
      <div className="dashboard__stat">
        <span className="dashboard__stat-value">{stats.avg ?? '—'}</span>
        <span className="dashboard__stat-label">{t('dashboard.average')}</span>
      </div>
      <div className="dashboard__stat">
        <span className="dashboard__stat-value">{stats.max ?? '—'}</span>
        <span className="dashboard__stat-label">{t('dashboard.max')}</span>
      </div>
    </div>
  );
}
