// Animated loading spinner with accessible status role.
export default function Spinner({ size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-4 w-4 border-2' : 'h-8 w-8 border-4';

  return (
    <span
      role="status"
      aria-label="Chargement"
      className={`inline-block animate-spin rounded-full border-border border-t-accent ${sizeClass}`}
    />
  );
}
