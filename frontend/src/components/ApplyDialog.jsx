import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from './Alert';
import Button from './Button';

// Native modal dialog for submitting a student application with an optional motivation message.
export default function ApplyDialog({
  open,
  offerTitle,
  companyName,
  submitting,
  error,
  onClose,
  onSubmit,
}) {
  const dialogRef = useRef(null);
  const textareaId = useId();
  const titleId = useId();
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleCancel(event) {
    if (submitting) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    onClose();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current && !submitting) {
      onClose();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    onSubmit(message);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className="m-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-primary/40"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        <div className="space-y-1">
          <h2 id={titleId} className="font-heading text-xl font-bold text-text">
            Postuler à {offerTitle}
          </h2>
          {companyName && <p className="text-sm text-muted">{companyName}</p>}
        </div>

        {error && (
          <Alert variant="error" className="space-y-2">
            <p>{error.message}</p>
            {error.showProfileLink && (
              <p>
                <Link
                  to="/profile"
                  onClick={onClose}
                  className="font-semibold underline"
                >
                  Compléter mon profil
                </Link>
              </p>
            )}
          </Alert>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={textareaId}
              className="text-sm font-medium text-text"
            >
              Message de motivation (facultatif)
            </label>
            <span className="text-xs text-muted">{message.length} / 1000</span>
          </div>
          <textarea
            id={textareaId}
            rows={5}
            maxLength={1000}
            value={message}
            disabled={submitting}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Présentez brièvement votre parcours et votre motivation..."
            className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm text-text placeholder:text-muted focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={submitting}>
            Envoyer ma candidature
          </Button>
        </div>
      </form>
    </dialog>
  );
}
