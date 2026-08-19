import PageShell from '../components/layout/PageShell';
import { useLanguage } from '../i18n/LanguageContext';

export default function InvalidLinkPage() {
  const { t } = useLanguage();

  return (
    <PageShell title={t('respond.invalidTitle')}>
      <div className="notice">
        <p className="notice__body">{t('respond.invalidBody')}</p>
      </div>
    </PageShell>
  );
}
