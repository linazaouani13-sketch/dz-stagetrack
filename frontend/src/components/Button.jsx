import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Spinner from './Spinner';

// Action button supporting primary/secondary/accent/ghost variants, loading state, and router links.
export default function Button({
  children,
  variant = 'primary',
  arrow = false,
  loading = false,
  disabled = false,
  to,
  type = 'button',
  className = '',
  ...props
}) {
  const baseClasses =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60';

  const variantClasses = {
    primary: 'bg-primary text-white hover:bg-primary-hover',
    secondary: 'border border-border bg-surface text-text hover:bg-bg',
    accent: 'bg-accent text-white hover:opacity-90',
    ghost: 'text-text hover:bg-bg',
  };

  const classes = `${baseClasses} ${variantClasses[variant] || variantClasses.primary} ${className}`;

  const content = (
    <>
      {loading && <Spinner size="sm" />}
      <span>{children}</span>
      {arrow && !loading && (
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...props}
    >
      {content}
    </button>
  );
}
