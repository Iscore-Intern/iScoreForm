import { useId } from 'react';
import FieldError from './FieldError';

export default function RadioGroup({ label, error, options, value, onChange, inputRef }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset className="field choice-group" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="field__label">{label}</legend>
      <div className="choice-group__options">
        {options.map((option, index) => (
          <label className={`choice${value === option ? ' choice--selected' : ''}`} key={option}>
            <input
              type="radio"
              name={id}
              value={option}
              checked={value === option}
              ref={index === 0 ? inputRef : undefined}
              onChange={() => onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
