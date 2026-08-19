export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <span className="field__error" id={id} role="alert">
      {message}
    </span>
  );
}
