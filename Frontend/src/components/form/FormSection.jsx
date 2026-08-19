import Icon from '../Icon';

export default function FormSection({ title, description, icon, children }) {
  return (
    <section className="section">
      {title && (
        <div className="section__head">
          {icon && (
            <span className="section__icon" aria-hidden="true">
              <Icon name={icon} />
            </span>
          )}
          <div className="section__heading">
            <h2 className="section__title">{title}</h2>
            {description && <p className="section__description">{description}</p>}
          </div>
        </div>
      )}
      <div className="section__body">{children}</div>
    </section>
  );
}
