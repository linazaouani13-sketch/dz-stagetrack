import { CheckCircle2, Lock } from 'lucide-react';
import { OFFER_STATUS_LABELS } from '../utils/companyOffers';

// Pill badge displaying offer visibility status with both icon and text.
export default function OfferStatusBadge({ status }) {
  const isOpen = status === 'OPEN';
  const label = OFFER_STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
        isOpen
          ? 'border-success/25 bg-success-soft text-success'
          : 'border-border bg-bg text-muted'
      }`}
    >
      {isOpen ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}
