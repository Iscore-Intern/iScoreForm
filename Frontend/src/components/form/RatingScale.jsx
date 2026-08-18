import { useId } from 'react';
import FieldError from './FieldError';

const SCALE = [1, 2, 3, 4, 5];

export default function RatingScale({ label, error, value, onChange, lowLabel, highLabel, inputRef }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset className="field" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="field__label">{label}</legend>
      <div className="rating">
        {SCALE.map((score, index) => (
          <label className={`rating__item${value === score ? ' rating__item--selected' : ''}`} key={score}>
            <input
              type="radio"
              name={id}
              value={score}
              checked={value === score}
              ref={index === 0 ? inputRef : undefined}
              onChange={() => onChange(score)}
            />
            <span>{score}</span>
          </label>
        ))}
      </div>
      <div className="rating__legend">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
