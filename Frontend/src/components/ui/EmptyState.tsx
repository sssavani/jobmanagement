export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="text-center py-5 text-muted">
      <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50" />
      <h2 className="h6 fw-semibold text-secondary">{title}</h2>
      {description ? <p className="small mb-0">{description}</p> : null}
    </div>
  );
}