import { getInitials } from '../utils/format';
import Avatar from './Avatar';
import StatusBadge from './StatusBadge';

function formatShortDate(isoDate) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

// Selectable application list row showing company avatar, offer title, status, and applied date.
export default function ApplicationListItem({
  application,
  selected,
  onSelect,
}) {
  const companyName = application.offer?.company_name || 'Entreprise';
  const companyCity = application.offer?.company_city;
  const appliedLabel = formatShortDate(application.applied_at);

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(application.id)}
      className={`flex w-full items-start gap-3 border-b border-border p-4 text-left transition last:border-b-0 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset ${
        selected
          ? 'border-l-4 border-l-accent bg-accent-soft/50'
          : 'border-l-4 border-l-transparent bg-surface hover:bg-bg'
      }`}
    >
      <Avatar initials={getInitials(companyName)} variant="sky" size="sm" />

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="line-clamp-1 font-heading text-sm font-semibold text-text">
            {application.offer?.title || 'Offre'}
          </p>
          <StatusBadge status={application.status} />
        </div>

        <p className="truncate text-xs text-muted">
          {companyCity ? `${companyName} · ${companyCity}` : companyName}
        </p>

        {appliedLabel && (
          <p className="text-xs text-muted">Postulée le {appliedLabel}</p>
        )}
      </div>
    </button>
  );
}
