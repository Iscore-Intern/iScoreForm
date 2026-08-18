import { forwardRef, useId } from 'react';
import FieldError from './FieldError';

const TextField = forwardRef(function TextField(
  { label, hint, error, required, ...inputProps },
  ref,
) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
        {hint && <span className="field__hint">{hint}</span>}
      </label>
      <input
        {...inputProps}
        id={id}
        ref={ref}
        type={inputProps.type ?? 'text'}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`field__control${error ? ' field__control--error' : ''}`}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
});

export default TextField;
