import { forwardRef, useId } from 'react';
import FieldError from './FieldError';

const Checkbox = forwardRef(function Checkbox({ label, error, checked, onChange }, ref) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label className={`checkbox${error ? ' checkbox--error' : ''}`} htmlFor={id}>
        <input
          id={id}
          ref={ref}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <span>{label}</span>
      </label>
      <FieldError id={errorId} message={error} />
    </div>
  );
});

export default Checkbox;
