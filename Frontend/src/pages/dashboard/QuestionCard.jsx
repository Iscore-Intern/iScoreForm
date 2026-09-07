import { useLanguage } from '../../i18n/LanguageContext';
import CategoryBarChart from './CategoryBarChart';
import DateHistogram from './DateHistogram';
import NumberStats from './NumberStats';

/** One question's card: badge, text, answered/skipped meta, then its chart. */
export default function QuestionCard({ question, isPrinting }) {
  const { t } = useLanguage();

  return (
    <div className="dashboard-card">
      <div className="dashboard-card__header">
        <span className="dashboard-card__badge">{t(`dashboard.types.${question.type}`)}</span>
      </div>
      <h3 className="dashboard-card__title">{question.text}</h3>
      <p className="dashboard-card__meta">
        {t('dashboard.answered', { count: question.answeredCount })}
        {' · '}
        {t('dashboard.skipped', { count: question.skippedCount })}
        {question.notShownCount > 0 && (
          <>
            {' · '}
            {t('dashboard.notShown', { count: question.notShownCount })}
          </>
        )}
      </p>

      {question.answeredCount === 0 ? (
        <p className="dashboard-card__empty">{t('dashboard.noResponses')}</p>
      ) : question.type === 'number' ? (
        <NumberStats question={question} />
      ) : question.type === 'date' ? (
        <DateHistogram question={question} isPrinting={isPrinting} />
      ) : (
        <CategoryBarChart question={question} isPrinting={isPrinting} />
      )}
    </div>
  );
}
