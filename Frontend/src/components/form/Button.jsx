export default function Button({ variant = 'primary', type = 'button', className = '', children, ...buttonProps }) {
  const combinedClassName = `btn btn--${variant}${className ? ` ${className}` : ''}`;
  return (
    <button {...buttonProps} type={type} className={combinedClassName}>
      {children}
    </button>
  );
}

