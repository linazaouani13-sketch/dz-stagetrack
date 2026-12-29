import { useId } from 'react';

// Accessible form textarea with label, live character counter, and error state.
export default function Textarea({
  label,
  error,
  helperText,
  maxLength,
  value = '',
  id,
  className = '',
  rows = 4,
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const helperId = `${textareaId}-helper`;

  const describedBy =
    [error ? errorId : null, helperText ? helperId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  const length = String(value ?? '').length;

  return (
    <div className="flex flex-col gap-1.5">
      {(label || maxLength !== undefined) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label
              htmlFor={textareaId}
              className="text-sm font-medium text-text"
            >
              {label}
            </label>
          ) : (
            <span />
          )}
          {maxLength !== undefined && (
            <span className="text-xs text-muted">
              {length} / {maxLength}
            </span>
          )}
        </div>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full rounded-xl border bg-surface p-3.5 text-sm text-text placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
          error ? 'border-error' : 'border-border'
        } ${className}`}
        {...props}
      />
      {helperText && !error && (
        <p id={helperId} className="text-xs text-muted">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
