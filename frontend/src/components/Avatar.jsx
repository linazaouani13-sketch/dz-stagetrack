// Rounded square avatar displaying initials in sky blue or navy.
export default function Avatar({ initials, variant = 'sky', size = 'md' }) {
  const variantClasses =
    variant === 'navy' ? 'bg-primary text-white' : 'bg-sky text-primary';

  const sizeClasses = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl font-heading font-semibold ${variantClasses} ${sizeClasses}`}
    >
      {initials}
    </span>
  );
}
