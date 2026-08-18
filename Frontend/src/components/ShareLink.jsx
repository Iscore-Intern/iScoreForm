import { useState } from 'react';
import Button from './form/Button';
import { useLanguage } from '../i18n/LanguageContext';

export default function ShareLink({ url }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure origin or denied) — the input is selectable.
    }
  };

  return (
    <div className="share">
      <p className="share__label">{t('common.shareLabel')}</p>
      <div className="share__row">
        <input className="share__input" value={url} readOnly onFocus={(e) => e.target.select()} />
        <Button variant="secondary" onClick={copy}>
          {copied ? t('common.copied') : t('common.copy')}
        </Button>
      </div>
      <a className="share__open" href={url} target="_blank" rel="noreferrer">
        {t('common.openForm')}
      </a>
    </div>
  );
}
