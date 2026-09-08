import ReactCalendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import RadioGroup from './RadioGroup';
import RatingScale from './RatingScale';
import TextArea from './TextArea';
import TextField from './TextField';
import Button from './Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { UPLOAD_ACCEPT_ATTR, MAX_UPLOAD_BYTES } from '../../utils/uploads';

export default function QuestionField({ question, error, value, onChange, inputRef }) {
  const { t } = useLanguage();
  const ANSWER_MAX = 2000;
  
  const common = {
    label: question.text + (question.isRequired ? ' *' : ''),
    error,
  };

  switch (question.type) {
    case 'long':
      return (
        <TextArea
          {...common}
          ref={inputRef}
          maxLength={ANSWER_MAX}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          dir="auto"
        />
      );
    case 'multipleChoice':
      return (
        <RadioGroup
          {...common}
          inputRef={inputRef}
          options={question.options}
          value={value}
          onChange={onChange}
        />
      );
    case 'checkbox': {
      const selected = Array.isArray(value) ? value : [];
      const handleToggle = (optionText) => {
        const next = selected.includes(optionText)
          ? selected.filter((item) => item !== optionText)
          : [...selected, optionText];
        onChange(next);
      };

      return (
        <div className="form-field" ref={inputRef}>
          <label className="form-field__label">{common.label}</label>
          <div className="checkbox-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBlock: '0.5rem' }}>
            {(question.options || []).map((option, optIdx) => {
              const isChecked = selected.includes(option);
              return (
                <label
                  key={`${option}-${optIdx}`}
                  className="checkbox-option-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.6rem 0.9rem',
                    borderRadius: '8px',
                    border: isChecked ? '1px solid #503996' : '1px solid #e5e7eb',
                    backgroundColor: isChecked ? 'rgba(80, 57, 150, 0.05)' : '#fff',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggle(option)}
                    style={{
                      width: '1.2rem',
                      height: '1.2rem',
                      accentColor: '#503996',
                      cursor: 'pointer',
                    }}
                  />
                  <span dir="auto" style={{ fontSize: 'var(--font-size-sm, 0.95rem)', fontWeight: isChecked ? 600 : 400, color: isChecked ? '#2e1065' : 'inherit' }}>
                    {option}
                  </span>
                </label>
              );
            })}
          </div>
          {error && <p className="form-field__error" role="alert">{error}</p>}
        </div>
      );
    }

    case 'rating':
      return (
        <RatingScale
          {...common}
          inputRef={inputRef}
          value={value}
          lowLabel={t('respond.ratingLow') || '1'}
          highLabel={t('respond.ratingHigh') || '5'}
          onChange={onChange}
        />
      );
    case 'number':
      return (
        <TextField
          {...common}
          ref={inputRef}
          type="number"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          dir="auto"
        />
      );
    case 'email':
      return (
        <TextField
          {...common}
          ref={inputRef}
          type="email"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          dir="auto"
        />
      );
    case 'date':
      return (
        <div className="form-field">
          <label className="form-field__label">{common.label}</label>
          <div className="calendar-wrapper" style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <ReactCalendar
              inputRef={inputRef}
              value={value ? new Date(value) : null}
              onChange={(date) => onChange(date.toISOString())}
            />
          </div>
          {error && <p className="form-field__error" role="alert">{error}</p>}
        </div>
      );
    case 'file':
      return (
        <div className="form-field">
          <label className="form-field__label">{common.label}</label>
          <p className="form-field__hint">
            {t('validation.fileTypesHint', { max: MAX_UPLOAD_BYTES / (1024 * 1024) })}
          </p>
          <input
            type="file"
            accept={UPLOAD_ACCEPT_ATTR}
            ref={inputRef}
            onChange={(event) => onChange(event.target.files[0])}
            style={{ 
              display: 'block', 
              marginTop: '0.5rem', 
              marginBottom: '0.5rem',
              padding: '0.5rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              backgroundColor: '#f9fafb',
              width: '100%',
              cursor: 'pointer'
            }}
          />
          {error && <p className="form-field__error" role="alert">{error}</p>}
        </div>
      );
    case 'scale': {
      const EMOJI_MAP = {
        very_happy: '😄 Very Happy',
        happy: '🙂 Happy',
        neutral: '😐 Neutral',
        not_happy: '😕 Not Happy',
        very_unhappy: '😞 Very Unhappy'
      };
      const scaleChoices = question.choices || ['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy'];
      
      return (
        <div className="form-field" ref={inputRef}>
          <label className="form-field__label">{common.label}</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            {scaleChoices.map(choice => (
              <Button
                key={choice}
                type="button"
                variant={value === choice ? 'primary' : 'ghost'}
                onClick={() => onChange(choice)}
                style={{ padding: '0.5rem 1rem', border: '1px solid #ddd' }}
              >
                {EMOJI_MAP[choice] || choice}
              </Button>
            ))}
          </div>
          {error && <p className="form-field__error" role="alert">{error}</p>}
        </div>
      );
    }
    case 'short':
    default:
      return (
        <TextField
          {...common}
          ref={inputRef}
          maxLength={ANSWER_MAX}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          dir="auto"
        />
      );
  }
}
