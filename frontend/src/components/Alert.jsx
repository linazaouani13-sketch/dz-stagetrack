export default function Alert({ variant = 'info', children, className = '' }) {
  const variantClasses = {
    error: 'border-error/30 bg-error-bg text-error',
    success: 'border-success/30 bg-success-bg text-success',
    info: 'border-border bg-surface text-text',
  };

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-4 py-3 text-sm font-medium ${variantClasses[variant] || variantClasses.info} ${className}`}
    >
      {children}
    </div>
  );
}
