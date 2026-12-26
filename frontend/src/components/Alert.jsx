// Contextual feedback banner supporting error, success, and info variants.
export default function Alert({ variant = 'info', children, className = '' }) {
  const variantClasses = {
    error: 'border-error/25 bg-error-soft text-error',
    success: 'border-success/25 bg-success-soft text-success',
    info: 'border-border bg-sky text-text',
  };

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm font-medium ${variantClasses[variant] || variantClasses.info} ${className}`}
    >
      {children}
    </div>
  );
}
