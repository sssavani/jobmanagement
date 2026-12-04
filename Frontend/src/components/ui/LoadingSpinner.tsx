export function LoadingSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="text-center py-5 text-muted">
      <div className="spinner-border text-primary" role="status" />
      <p className="small mt-2 mb-0">{label}</p>
    </div>
  );
}