import { Calendar, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fullName, getNextActions } from '../utils/candidates';
import { getInitials } from '../utils/format';
import Avatar from './Avatar';
import Button from './Button';
import Card from './Card';
import CompatBadge from './CompatBadge';
import SkillChip from './SkillChip';
import StatusBadge from './StatusBadge';

function formatAppliedDate(isoDate) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return `Reçue le ${formatted}`;
}

// Application card for company recruiters showing candidate summary, compatibility, expandable details, and transition actions.
export default function CandidateCard({ application, onAction, busy = false }) {
  const student = application?.student;
  const match = application?.match;
  const name = fullName(student);
  const initials = getInitials(name);

  const metaLine = [student?.university_name, student?.specialty_name]
    .filter(Boolean)
    .join(' · ');

  const skills = Array.isArray(student?.skills) ? student.skills : [];
  const visibleSkills = skills.slice(0, 6);
  const extraSkillsCount = Math.max(0, skills.length - 6);

  const matchedSkills = Array.isArray(match?.matched) ? match.matched : [];
  const missingSkills = Array.isArray(match?.missing) ? match.missing : [];

  const appliedLabel = formatAppliedDate(application?.applied_at);
  const actions = getNextActions(application?.status);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar initials={initials} variant="sky" size="md" />
          <div className="min-w-0">
            <h3 className="truncate font-heading text-base font-bold text-text">
              {name}
            </h3>
            {metaLine && (
              <p className="truncate text-sm text-muted">{metaLine}</p>
            )}
          </div>
        </div>

        <StatusBadge status={application?.status} />
      </div>

      {(match?.score !== null && match?.score !== undefined) ||
      visibleSkills.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <CompatBadge score={match?.score} />
          {visibleSkills.map((skill) => (
            <SkillChip key={skill}>{skill}</SkillChip>
          ))}
          {extraSkillsCount > 0 && <SkillChip>+{extraSkillsCount}</SkillChip>}
        </div>
      ) : null}

      {appliedLabel && (
        <p className="inline-flex items-center gap-1.5 text-xs text-muted">
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{appliedLabel}</span>
        </p>
      )}

      <details className="rounded-xl border border-border bg-bg/50 px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold text-text">
          Détails
        </summary>
        <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm">
          <div>
            <p className="text-xs font-semibold text-muted uppercase">
              Message de motivation
            </p>
            {application?.message ? (
              <p className="mt-1 whitespace-pre-line text-text">
                {application.message}
              </p>
            ) : (
              <p className="mt-1 text-muted">Aucun message.</p>
            )}
          </div>

          {matchedSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted uppercase">
                Compétences en commun
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {matchedSkills.map((skill) => (
                  <SkillChip key={skill}>{skill}</SkillChip>
                ))}
              </div>
            </div>
          )}

          {missingSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted uppercase">
                Compétences manquantes
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {missingSkills.map((skill) => (
                  <SkillChip key={skill}>{skill}</SkillChip>
                ))}
              </div>
            </div>
          )}
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {actions.length > 0 ? (
            actions.map((action) => {
              const isDanger = action.variant === 'danger';
              const buttonVariant = isDanger ? 'primary' : action.variant;

              return (
                <Button
                  key={action.to}
                  variant={buttonVariant}
                  loading={busy}
                  disabled={busy}
                  onClick={() => onAction(application, action.to)}
                  className={`min-h-11 px-4 py-2 text-xs ${
                    isDanger ? 'bg-error hover:bg-error/90' : ''
                  }`}
                >
                  {action.label}
                </Button>
              );
            })
          ) : (
            <p className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Décision définitive : aucune action possible.</span>
            </p>
          )}
        </div>

        <Link
          to={`/company/candidates/${application.id}`}
          className="text-xs font-semibold text-accent-text hover:underline"
        >
          Voir le profil complet
        </Link>
      </div>
    </Card>
  );
}
