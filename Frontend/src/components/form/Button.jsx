export default function Button({ variant = 'primary', type = 'button', children, ...buttonProps }) {
  return (
    <button {...buttonProps} type={type} className={`btn btn--${variant}`}>
      {children}
    </button>
  );
}
