import { ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  formatDeadline,
  formatDuration,
  formatRelativeDate,
  getInitials,
} from '../utils/format';
import Avatar from './Avatar';
import Badge from './Badge';
import CompatBadge from './CompatBadge';
import SkillChip from './SkillChip';

// Clickable offer summary card displaying company info, badges, metadata, skills, and deadline.
export default function OfferCard({ offer }) {
  const companyName = offer.company?.name || 'Entreprise';
  const relativeDate = formatRelativeDate(offer.created_at);
  const typeLabel = offer.type === 'PFE' ? 'PFE' : 'Stage';
  const durationLabel = formatDuration(offer.duration_months);
  const deadlineLabel = formatDeadline(offer.deadline);

  const skills = Array.isArray(offer.skills) ? offer.skills : [];
  const visibleSkills = skills.slice(0, 4);
  const extraSkillsCount = Math.max(0, skills.length - 4);

  const restrictedUniversities = Array.isArray(offer.restricted_universities)
    ? offer.restricted_universities
    : [];
  const universityNames = restrictedUniversities.map((u) => u.name).join(', ');

  return (
    <Link
      to={`/offers/${offer.id}`}
      className="group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-xs transition hover:border-accent/50 hover:shadow-md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar initials={getInitials(companyName)} variant="sky" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text">
              {companyName}
            </p>
            {relativeDate && (
              <p className="text-xs text-muted">{relativeDate}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge>{typeLabel}</Badge>
          <CompatBadge score={offer.match?.score} />
          {restrictedUniversities.length > 0 && (
            <Badge
              title={universityNames}
              className="border-transparent bg-sky text-status-recue-text"
            >
              Universités partenaires
            </Badge>
          )}
        </div>

        <h2 className="line-clamp-2 font-heading text-lg font-semibold text-text group-hover:text-accent-text">
          {offer.title}
        </h2>

        {(offer.location || durationLabel) && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
            {offer.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{offer.location}</span>
              </span>
            )}
            {durationLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{durationLabel}</span>
              </span>
            )}
          </div>
        )}

        {visibleSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleSkills.map((skill) => (
              <SkillChip key={skill}>{skill}</SkillChip>
            ))}
            {extraSkillsCount > 0 && <SkillChip>+{extraSkillsCount}</SkillChip>}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
        <span className="text-muted">{deadlineLabel || ''}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-accent-text group-hover:underline">
          <span>Voir l&apos;offre</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
