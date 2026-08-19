import ReactCalendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import RadioGroup from './RadioGroup';
import RatingScale from './RatingScale';
import TextArea from './TextArea';
import TextField from './TextField';
import { useLanguage } from '../../i18n/LanguageContext';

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
          <label className="form-field__label">{common.label} (PDF Only)</label>
          <input
            type="file"
            accept="application/pdf"
            ref={inputRef}
            onChange={(event) => onChange(event.target.files[0])}
            style={{ display: 'block', marginTop: '0.5rem', marginBottom: '0.5rem' }}
          />
          {error && <p className="form-field__error" role="alert">{error}</p>}
        </div>
      );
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
