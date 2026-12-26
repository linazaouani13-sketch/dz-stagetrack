// Neutral pill badge for offer types such as PFE or Stage.
export default function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-muted ${className}`}
    >
      {children}
    </span>
  );
}
