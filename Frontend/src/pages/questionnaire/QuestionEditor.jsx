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
  pageOptions = null,
  availableSources = [],
}) {
  const { t } = useLanguage();

  const allTypes = [
    { value: 'short', label: t('questionnaire.types.short') || 'Short Text' },
    { value: 'long', label: t('questionnaire.types.long') || 'Long Text' },
    { value: 'multipleChoice', label: t('questionnaire.types.multipleChoice') || 'Multiple Choice' },
    { value: 'checkbox', label: t('questionnaire.types.checkbox') || 'Checkbox (Multiple selection)' },
    { value: 'rating', label: t('questionnaire.types.rating') || 'Rating' },
    { value: 'number', label: 'Number' },
    { value: 'email', label: 'Email' },
    { value: 'date', label: 'Date (Calendar)' },
    { value: 'file', label: 'File Upload (PDF, Word or picture)' },
    { value: 'scale', label: 'Satisfaction Scale (Emojis)' },
  ];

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
    const needsOptions = type === 'multipleChoice' || type === 'checkbox';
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

  const hasOptions = question.type === 'multipleChoice' || question.type === 'checkbox';

  return (
    <div className="question-card">
      <div className="question-card__header">
        <span className="question-card__number">
          {t('questionnaire.question', { number: index + 1 })}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {pageOptions && pageOptions.length > 1 && (
            <div style={{ minWidth: '120px' }}>
              <Select
                aria-label={t('questionnaire.assignToPage') || 'Page'}
                options={pageOptions}
                value={question.pageNumber || 1}
                onChange={(event) => onChange({ ...question, pageNumber: Number(event.target.value) || 1 })}
              />
            </div>
          )}
          {canRemove && (
            <Button variant="danger-ghost" onClick={onRemove}>
              {t('questionnaire.removeQuestion')}
            </Button>
          )}
        </div>
      </div>

      <TextField
        ref={errors.text ? firstInvalidRef : undefined}
        label={t('questionnaire.questionText')}
        placeholder={t('questionnaire.questionTextPlaceholder')}
        value={question.text}
        error={errors.text}
        onChange={(event) => onChange({ ...question, text: event.target.value })}
      />

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <Select
            label={t('questionnaire.questionType')}
            options={allTypes}
            value={question.type}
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

      {hasOptions && (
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
              {question.options.length > 1 && (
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

      {availableSources.length > 0 && (
        <div className="options">
          <Checkbox
            label={t('questionnaire.branching.enable')}
            checked={Boolean(question.showIf)}
            onChange={(checked) =>
              onChange({
                ...question,
                showIf: checked ? { questionKey: availableSources[0].key, values: [] } : null,
              })
            }
          />

          {question.showIf && (
            <>
              <Select
                label={t('questionnaire.branching.sourceLabel')}
                options={availableSources.map((source) => ({ value: source.key, label: source.text }))}
                value={question.showIf.questionKey}
                onChange={(event) =>
                  onChange({ ...question, showIf: { questionKey: event.target.value, values: [] } })
                }
              />

              <span className="options__label">{t('questionnaire.branching.valuesLabel')}</span>
              {(availableSources.find((source) => source.key === question.showIf.questionKey)?.options || []).map(
                (optionText) => {
                  const checked = question.showIf.values.includes(optionText);
                  return (
                    <Checkbox
                      key={optionText}
                      label={optionText}
                      checked={checked}
                      onChange={(isChecked) =>
                        onChange({
                          ...question,
                          showIf: {
                            ...question.showIf,
                            values: isChecked
                              ? [...question.showIf.values, optionText]
                              : question.showIf.values.filter((value) => value !== optionText),
                          },
                        })
                      }
                    />
                  );
                },
              )}
              <FieldError message={errors.showIf} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

