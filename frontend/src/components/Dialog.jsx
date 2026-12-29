import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

// Generic native <dialog> wrapper supporting Escape, backdrop click, close button, and focus restoration.
export default function Dialog({
  open,
  title,
  onClose,
  disableClose = false,
  children,
  className = '',
}) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open) {
      if (!dialog.open) {
        previousFocusRef.current = document.activeElement;
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      if (opener && typeof opener.focus === 'function') {
        opener.focus();
      }
    }
  }, [open]);

  function handleCancel(event) {
    event.preventDefault();
    if (!disableClose) {
      onClose();
    }
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current && !disableClose) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={`m-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-primary/40 ${className}`}
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-heading text-xl font-bold text-text">
            {title}
          </h2>
          <button
            type="button"
            disabled={disableClose}
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-bg hover:text-text disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
