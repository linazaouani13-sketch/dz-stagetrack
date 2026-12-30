import {
  Briefcase,
  Calendar,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Lock,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchApplicationDetail,
  updateApplicationStatus,
} from '../../api/applications';
import Alert from '../../components/Alert';
import ApplicationTimeline from '../../components/ApplicationTimeline';
import Avatar from '../../components/Avatar';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import CompatBadge from '../../components/CompatBadge';
import Dialog from '../../components/Dialog';
import SkillChip from '../../components/SkillChip';
import StatusBadge from '../../components/StatusBadge';
import { useApi } from '../../hooks/useApi';
import { STATUS_LABELS } from '../../utils/applications';
import {
  fullName,
  getNextActions,
  needsConfirmation,
} from '../../utils/candidates';
import { getInitials } from '../../utils/format';
import { CV_TYPE_LABELS } from '../../utils/profile';

const CV_TYPE_ICONS = {
  EDUCATION: GraduationCap,
  EXPERIENCE: Briefcase,
  PROJECT: FolderGit2,
};

function formatShortDate(isoDate) {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatCvMonth(isoDate) {
  if (!isoDate) {
    return '';
  }
  const [year, month] = String(isoDate).split('-').map(Number);
  if (!year || !month) {
    return isoDate;
  }
  const date = new Date(year, month - 1, 1);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6 animate-pulse lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="h-44 rounded-2xl border border-border bg-surface" />
        <div className="h-36 rounded-2xl border border-border bg-surface" />
        <div className="h-56 rounded-2xl border border-border bg-surface" />
      </div>
      <div className="space-y-6 lg:col-span-1">
        <div className="h-48 rounded-2xl border border-border bg-surface" />
        <div className="h-48 rounded-2xl border border-border bg-surface" />
        <div className="h-56 rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}

// Company candidate detail page showing full profile, CV, cached GitHub, timeline, and transition actions.
export default function CandidateDetail() {
  const { applicationId } = useParams();
  const { data, error, loading, slow, reload } = useApi(
    (signal) => fetchApplicationDetail(applicationId, signal),
    [applicationId],
  );

  const [busy, setBusy] = useState(false);
  const [confirmToStatus, setConfirmToStatus] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const student = data?.student;
  const application = data?.application;
  const offer = data?.offer;
  const match = data?.match;
  const name = fullName(student);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = student
      ? `${name} — DZ-StageTrack`
      : 'Détail de la candidature — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, [student, name]);

  async function performStatusChange(toStatus) {
    if (busy || !application) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await updateApplicationStatus(application.id, toStatus);
      setConfirmToStatus(null);
      setFeedback({
        variant: 'success',
        message: `La candidature de ${name} est passée à « ${STATUS_LABELS[toStatus]} ».`,
      });
      reload();
    } catch (err) {
      setConfirmToStatus(null);
      if (err?.status === 409) {
        setFeedback({
          variant: 'error',
          message: `${err.message}. La candidature a peut-être été modifiée entre-temps : la liste a été actualisée.`,
        });
        reload();
      } else if (err?.status === 404) {
        setFeedback({
          variant: 'error',
          message: 'Candidature introuvable.',
        });
        reload();
      } else {
        setFeedback({
          variant: 'error',
          message:
            err?.message ||
            'Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  function handleAction(toStatus) {
    setFeedback(null);
    if (needsConfirmation(toStatus)) {
      setConfirmToStatus(toStatus);
      return;
    }
    performStatusChange(toStatus);
  }

  const matchedSet = new Set(match?.matched || []);
  const otherSkills = Array.isArray(student?.skills)
    ? student.skills.filter((skill) => !matchedSet.has(skill))
    : [];
  const actions = getNextActions(application?.status);
  const github = student?.github;
  const repos = Array.isArray(github?.repos) ? github.repos.slice(0, 5) : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/company/candidates"
          className="text-sm font-semibold text-accent-text hover:underline"
        >
          ← Retour aux candidatures
        </Link>
      </div>

      <ColdStartNotice visible={loading && slow} />

      {loading && <DetailSkeleton />}

      {!loading && error?.status === 404 && (
        <Card className="space-y-4">
          <h1 className="font-heading text-2xl font-bold text-text">
            Candidature introuvable.
          </h1>
          <p className="text-sm text-muted">
            Cette candidature n&apos;existe pas ou n&apos;appartient pas à votre
            entreprise.
          </p>
          <div>
            <Button to="/company/candidates" variant="secondary">
              Retour aux candidatures
            </Button>
          </div>
        </Card>
      )}

      {!loading && error && error.status !== 404 && (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{error.message}</span>
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        </Alert>
      )}

      {!loading && !error && data && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="space-y-6 lg:col-span-2">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar
                    initials={getInitials(name)}
                    variant="sky"
                    size="md"
                  />
                  <div>
                    <h1 className="font-heading text-2xl font-bold text-text">
                      {name}
                    </h1>
                    <p className="text-sm text-muted">
                      {[student.university_name, student.specialty_name]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
                <StatusBadge status={application.status} />
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3 text-sm">
                <Link
                  to={`/company/candidates?offer=${offer.id}`}
                  className="font-semibold text-accent-text hover:underline"
                >
                  {offer.title}
                </Link>
                {application.applied_at && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Reçue le {formatShortDate(application.applied_at)}
                    </span>
                  </span>
                )}
              </div>
            </Card>

            <Card className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-text">
                Message de motivation
              </h2>
              {application.message ? (
                <p className="whitespace-pre-line text-sm text-text">
                  {application.message}
                </p>
              ) : (
                <p className="text-sm text-muted">Aucun message.</p>
              )}
            </Card>

            {student.bio && (
              <Card className="space-y-2">
                <h2 className="font-heading text-lg font-bold text-text">
                  Bio
                </h2>
                <p className="whitespace-pre-line text-sm text-text">
                  {student.bio}
                </p>
              </Card>
            )}

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Parcours
              </h2>
              {!Array.isArray(student.cv_entries) ||
              student.cv_entries.length === 0 ? (
                <p className="text-sm text-muted">
                  Aucune entrée de parcours renseignée.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {student.cv_entries.map((entry) => {
                    const Icon = CV_TYPE_ICONS[entry.type] || GraduationCap;
                    const start = formatCvMonth(entry.start_date);
                    const end = entry.end_date
                      ? formatCvMonth(entry.end_date)
                      : 'en cours';
                    const range = start ? `${start} – ${end}` : '';

                    return (
                      <li
                        key={entry.id}
                        className="space-y-1 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>
                            <Icon
                              className="mr-1.5 h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {CV_TYPE_LABELS[entry.type] || entry.type}
                          </Badge>
                          {range && (
                            <span className="text-xs text-muted">{range}</span>
                          )}
                        </div>
                        <h3 className="font-heading text-base font-bold text-text">
                          {entry.title}
                        </h3>
                        {entry.organization && (
                          <p className="text-sm font-medium text-muted">
                            {entry.organization}
                          </p>
                        )}
                        {entry.description && (
                          <p className="whitespace-pre-line text-sm text-text">
                            {entry.description}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold text-text">
                  Compatibilité
                </h2>
                <CompatBadge score={match?.score} />
              </div>

              {Array.isArray(match?.matched) && match.matched.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted uppercase">
                    Compétences en commun
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.matched.map((skill) => (
                      <SkillChip key={skill}>{skill}</SkillChip>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(match?.missing) && match.missing.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted uppercase">
                    Compétences manquantes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.missing.map((skill) => (
                      <SkillChip key={skill}>{skill}</SkillChip>
                    ))}
                  </div>
                </div>
              )}

              {otherSkills.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted uppercase">
                    Autres compétences
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {otherSkills.map((skill) => (
                      <SkillChip key={skill}>{skill}</SkillChip>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Projets GitHub
              </h2>

              {!github ? (
                <p className="text-sm text-muted">
                  Aucun profil GitHub renseigné.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {github.profile_url?.startsWith('https://') ? (
                      <a
                        href={github.profile_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-accent-text hover:underline"
                      >
                        <span>@{github.username}</span>
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <span className="text-sm font-semibold text-text">
                        @{github.username}
                      </span>
                    )}
                    {github.fetched_at && (
                      <span className="text-xs text-muted">
                        Données du {formatShortDate(github.fetched_at)}
                      </span>
                    )}
                  </div>

                  {Array.isArray(github.top_languages) &&
                    github.top_languages.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {github.top_languages.map((lang) => (
                          <SkillChip key={lang.language}>
                            {lang.language} ({lang.count})
                          </SkillChip>
                        ))}
                      </div>
                    )}

                  {repos.length > 0 && (
                    <ul className="divide-y divide-border">
                      {repos.map((repo, idx) => {
                        const safeUrl =
                          typeof repo.url === 'string' &&
                          repo.url.startsWith('https://')
                            ? repo.url
                            : null;

                        return (
                          <li
                            key={repo.url || repo.name || idx}
                            className="space-y-1 py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="flex items-start justify-between gap-2">
                              {safeUrl ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-sm font-semibold text-accent-text hover:underline"
                                >
                                  <span>{repo.name || 'Dépôt sans nom'}</span>
                                  <ExternalLink
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : (
                                <span className="text-sm font-semibold text-text">
                                  {repo.name || 'Dépôt sans nom'}
                                </span>
                              )}
                              <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                                <Star
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{repo.stars ?? 0}</span>
                              </span>
                            </div>
                            {repo.description && (
                              <p className="text-xs text-muted">
                                {repo.description}
                              </p>
                            )}
                            {repo.language && (
                              <p className="text-xs text-muted">
                                {repo.language}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Progression
              </h2>
              <ApplicationTimeline
                status={application.status}
                appliedAt={application.applied_at}
                updatedAt={application.updated_at}
              />
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Décision
              </h2>

              <div aria-live="polite">
                {feedback && (
                  <Alert variant={feedback.variant}>{feedback.message}</Alert>
                )}
              </div>

              {actions.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {actions.map((action) => {
                    const isDanger = action.variant === 'danger';
                    const buttonVariant = isDanger ? 'primary' : action.variant;

                    return (
                      <Button
                        key={action.to}
                        variant={buttonVariant}
                        loading={busy}
                        disabled={busy}
                        onClick={() => handleAction(action.to)}
                        className={`min-h-11 w-full ${
                          isDanger ? 'bg-error hover:bg-error/90' : ''
                        }`}
                      >
                        {action.label}
                      </Button>
                    );
                  })}
                </div>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Décision définitive : aucune action possible.</span>
                </p>
              )}
            </Card>
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(confirmToStatus)}
        title={
          confirmToStatus === 'ACCEPTEE'
            ? `Accepter la candidature de ${name} ?`
            : `Refuser la candidature de ${name} ?`
        }
        onClose={() => {
          if (!busy) {
            setConfirmToStatus(null);
          }
        }}
        disableClose={busy}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">Cette décision est définitive.</p>
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirmToStatus(null)}
            >
              Annuler
            </Button>
            <Button
              variant={confirmToStatus === 'ACCEPTEE' ? 'accent' : 'primary'}
              loading={busy}
              onClick={() => {
                if (confirmToStatus) {
                  performStatusChange(confirmToStatus);
                }
              }}
              className={
                confirmToStatus === 'REFUSEE'
                  ? 'bg-error hover:bg-error/90'
                  : ''
              }
            >
              Confirmer
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
