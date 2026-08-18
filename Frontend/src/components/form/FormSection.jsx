export default function FormSection({ title, description, children }) {
  return (
    <section className="section">
      {title && <h2 className="section__title">{title}</h2>}
      {description && <p className="section__description">{description}</p>}
      <div className="section__body">{children}</div>
    </section>
  );
}
