import Button from '../../components/form/Button';
import FieldError from '../../components/form/FieldError';
import Select from '../../components/form/Select';
import TextField from '../../components/form/TextField';
import Checkbox from '../../components/form/Checkbox';
import { useLanguage } from '../../i18n/LanguageContext';

export default function QuestionEditor({
  question,
  index,
  errors = {},
  canRemove,
  onChange,
  onRemove,
  firstInvalidRef,
  // Surveys are scored on the satisfaction scale and the dashboard reads
  // nothing else, so they only offer that one type.
  scaleOnly = false,
}) {
  const { t } = useLanguage();

  const allTypes = [
    { value: 'short', label: t('questionnaire.types.short') || 'Short Text' },
    { value: 'long', label: t('questionnaire.types.long') || 'Long Text' },
    { value: 'multipleChoice', label: t('questionnaire.types.multipleChoice') || 'Multiple Choice' },
    { value: 'rating', label: t('questionnaire.types.rating') || 'Rating' },
    { value: 'number', label: 'Number' },
    { value: 'email', label: 'Email' },
    { value: 'date', label: 'Date (Calendar)' },
    { value: 'file', label: 'File Upload (PDF, Word or picture)' },
    { value: 'scale', label: 'Satisfaction Scale (Emojis)' },
  ];

  const typeOptions = scaleOnly ? allTypes.filter((option) => option.value === 'scale') : allTypes;

  const updateOption = (optionId, value) => {
    onChange({
      ...question,
      options: question.options.map((option) =>
        option.id === optionId ? { ...option, value } : option,
      ),
    });
  };

  const addOption = () => {
    onChange({
      ...question,
      options: [...question.options, { id: crypto.randomUUID(), value: '' }],
    });
  };

  const removeOption = (optionId) => {
    onChange({
      ...question,
      options: question.options.filter((option) => option.id !== optionId),
    });
  };

  const handleTypeChange = (type) => {
    const needsOptions = type === 'multipleChoice';
    onChange({
      ...question,
      type,
      options:
        needsOptions && question.options.length === 0
          ? [
              { id: crypto.randomUUID(), value: '' },
              { id: crypto.randomUUID(), value: '' },
            ]
          : question.options,
    });
  };

  return (
    <div className="question-card">
      <div className="question-card__header">
        <span className="question-card__number">
          {t('questionnaire.question', { number: index + 1 })}
        </span>
        {canRemove && (
          <Button variant="danger-ghost" onClick={onRemove}>
            {t('questionnaire.removeQuestion')}
          </Button>
        )}
      </div>

      <TextField
        ref={errors.text ? firstInvalidRef : undefined}
        label={t('questionnaire.questionText')}
        placeholder={t('questionnaire.questionTextPlaceholder')}
        value={question.text}
        error={errors.text}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
      />

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <Select
            label={t('questionnaire.questionType')}
            options={typeOptions}
            value={question.type}
            disabled={scaleOnly}
            hint={scaleOnly ? t('questionnaire.scaleOnlyHint') : undefined}
            onChange={(event) => handleTypeChange(event.target.value)}
          />
        </div>
        <div style={{ marginTop: '2.2rem' }}>
          {/* Questions are required unless this is ticked. */}
          <Checkbox
            label={t('questionnaire.optionalQuestion')}
            checked={!question.isRequired}
            onChange={(checked) => onChange({ ...question, isRequired: !checked })}
          />
        </div>
      </div>

      {question.type === 'multipleChoice' && (
        <div className="options">
          <span className="options__label">{t('questionnaire.options')}</span>
          {question.options.map((option, optionIndex) => (
            <div className="options__row" key={option.id}>
              <TextField
                label={<span className="visually-hidden">{t('questionnaire.option', { number: optionIndex + 1 })}</span>}
                placeholder={t('questionnaire.optionPlaceholder')}
                value={option.value}
                error={errors.options?.[option.id]}
                onChange={(event) => updateOption(option.id, event.target.value)}
              />
              {question.options.length > 2 && (
                <Button
                  variant="danger-ghost"
                  onClick={() => removeOption(option.id)}
                  aria-label={t('questionnaire.removeOption')}
                >
                  ×
                </Button>
              )}
            </div>
          ))}
          <FieldError message={errors.optionsList} />
          <Button variant="ghost" onClick={addOption}>
            {t('questionnaire.addOption')}
          </Button>
        </div>
      )}
    </div>
  );
}
