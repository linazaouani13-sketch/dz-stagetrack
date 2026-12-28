import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { applyToOffer, fetchMyApplications } from '../api/applications';
import { ApiError } from '../api/client';
import { fetchOffer } from '../api/offers';
import { fetchMyProfile } from '../api/students';
import Alert from '../components/Alert';
import ApplyDialog from '../components/ApplyDialog';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import CompatBadge from '../components/CompatBadge';
import SkillChip from '../components/SkillChip';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import {
  formatDeadline,
  formatDuration,
  formatRelativeDate,
  getInitials,
} from '../utils/format';

function isDeadlinePassed(deadlineIso) {
  if (!deadlineIso) {
    return false;
  }
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return deadlineIso < todayStr;
}

function isSafeHttpUrl(url) {
  return (
    typeof url === 'string' &&
    (url.startsWith('http://') || url.startsWith('https://'))
  );
}

function OfferDetailSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-8 lg:flex-row"
    >
      <div className="flex-1 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-border" />
          <div className="h-4 w-40 rounded bg-border" />
        </div>
        <div className="h-8 w-3/4 rounded bg-border" />
        <div className="h-4 w-1/2 rounded bg-border" />
        <div className="h-48 rounded-2xl border border-border bg-surface p-6" />
        <div className="h-32 rounded-2xl border border-border bg-surface p-6" />
      </div>
      <div className="h-64 w-full rounded-2xl border border-border bg-surface p-6 lg:w-80" />
    </div>
  );
}

// Detailed offer view with student compatibility, eligibility checks, and application dialog.
export default function OfferDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();

  const successAlertRef = useRef(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState(null);
  const [applySuccess, setApplySuccess] = useState(false);
  const [submittedApplication, setSubmittedApplication] = useState(null);

  const [studentChecking, setStudentChecking] = useState(false);
  const [studentProfile, setStudentProfile] = useState(undefined);
  const [existingApplication, setExistingApplication] = useState(null);

  const {
    data: offer,
    error,
    loading,
    slow,
    reload,
  } = useApi((signal) => fetchOffer(id, signal), [id, user?.id]);

  useEffect(() => {
    const previousTitle = document.title;
    if (offer?.title) {
      document.title = `${offer.title} — DZ-StageTrack`;
    }
    return () => {
      document.title = previousTitle;
    };
  }, [offer?.title]);

  useEffect(() => {
    if (user?.role !== 'STUDENT') {
      return;
    }

    let active = true;
    const controller = new AbortController();

    async function loadStudentContext() {
      await Promise.resolve();
      if (!active) {
        return;
      }
      setStudentChecking(true);

      let profile;
      try {
        profile = await fetchMyProfile(controller.signal);
        if (!active) {
          return;
        }
        setStudentProfile(profile);
      } catch {
        if (!active) {
          return;
        }
        profile = undefined;
        setStudentProfile(undefined);
      }

      if (profile === null) {
        setExistingApplication(null);
        setStudentChecking(false);
        return;
      }

      try {
        const appsData = await fetchMyApplications(
          { limit: 50, offset: 0 },
          controller.signal,
        );
        if (!active) {
          return;
        }
        const items = appsData?.items || [];
        const matchApp = items.find(
          (item) => String(item.offer?.id) === String(id),
        );
        setExistingApplication(matchApp || null);
      } catch {
        if (!active) {
          return;
        }
        setExistingApplication(null);
      }

      setStudentChecking(false);
    }

    loadStudentContext();

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, user?.id, user?.role]);

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/offers');
    }
  }

  async function handleApplySubmit(message) {
    setSubmitting(true);
    setApplyError(null);
    try {
      const created = await applyToOffer(id, message);
      setSubmittedApplication(created);
      setDialogOpen(false);
      setApplySuccess(true);
      setTimeout(() => {
        successAlertRef.current?.focus();
      }, 0);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          setApplyError({ message: "Cette offre n'est plus disponible." });
        } else if (err.status === 409) {
          const mentionsProfile = /profil|profile/i.test(err.message);
          setApplyError({
            message: err.message,
            showProfileLink: mentionsProfile,
          });
        } else {
          setApplyError({ message: err.message });
        }
      } else {
        setApplyError({
          message:
            'Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const companyName = offer?.company?.name || 'Entreprise';
  const restrictedUniversities = Array.isArray(offer?.restricted_universities)
    ? offer.restricted_universities
    : [];
  const skills = Array.isArray(offer?.skills) ? offer.skills : [];
  const durationLabel = formatDuration(offer?.duration_months);
  const deadlineLabel = formatDeadline(offer?.deadline);
  const relativeDate = formatRelativeDate(offer?.created_at);

  const activeApplication = submittedApplication || existingApplication;
  const deadlinePassed = isDeadlinePassed(offer?.deadline);

  const universityRestrictedOut =
    restrictedUniversities.length > 0 &&
    studentProfile?.university_id !== undefined &&
    studentProfile?.university_id !== null &&
    !restrictedUniversities.some((u) => u.id === studentProfile.university_id);

  function renderApplyActionArea() {
    if (authLoading) {
      return (
        <div className="flex justify-center py-3">
          <Spinner size="sm" />
        </div>
      );
    }

    if (!user) {
      return (
        <div className="space-y-3">
          <Button to="/login" state={{ from: location }} className="w-full">
            Se connecter pour postuler
          </Button>
          <p className="text-center text-xs text-muted">
            Pas encore de compte ?{' '}
            <Link
              to="/register"
              className="font-semibold text-accent-text hover:underline"
            >
              Créer un compte
            </Link>
          </p>
        </div>
      );
    }

    if (user.role !== 'STUDENT') {
      return (
        <p className="text-sm text-muted">
          Connectez-vous avec un compte étudiant pour postuler.
        </p>
      );
    }

    if (studentChecking) {
      return (
        <div className="flex justify-center py-3">
          <Spinner size="sm" />
        </div>
      );
    }

    if (studentProfile === null) {
      return (
        <div className="space-y-3">
          <Alert variant="info">
            Complétez votre profil avant de postuler.
          </Alert>
          <Button to="/profile" className="w-full">
            Compléter mon profil
          </Button>
        </div>
      );
    }

    if (activeApplication) {
      return (
        <div className="space-y-3 rounded-xl border border-success/25 bg-success-soft p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-success">
              Candidature envoyée
            </span>
            <StatusBadge status={activeApplication.status || 'RECUE'} />
          </div>
          <Link
            to="/applications"
            className="inline-block text-xs font-semibold text-accent-text hover:underline"
          >
            Suivre mes candidatures →
          </Link>
        </div>
      );
    }

    if (universityRestrictedOut) {
      return (
        <div className="space-y-2">
          <Button disabled className="w-full">
            Postuler
          </Button>
          <p className="text-xs text-muted">
            Cette offre est réservée aux étudiants de certaines universités
            partenaires.
          </p>
        </div>
      );
    }

    if (deadlinePassed) {
      return (
        <div className="space-y-2">
          <Button disabled className="w-full">
            Postuler
          </Button>
          <p className="text-xs text-muted">La date limite est dépassée.</p>
        </div>
      );
    }

    return (
      <Button
        onClick={() => {
          setApplyError(null);
          setDialogOpen(true);
        }}
        className="w-full"
      >
        Postuler
      </Button>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Retour aux offres</span>
        </button>
      </div>

      {applySuccess && (
        <div ref={successAlertRef} tabIndex={-1} className="outline-none">
          <Alert
            variant="success"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Votre candidature a bien été envoyée.</span>
            <Link
              to="/applications"
              className="font-semibold text-success underline"
            >
              Suivre mes candidatures
            </Link>
          </Alert>
        </div>
      )}

      <ColdStartNotice visible={loading && slow} />

      {loading && <OfferDetailSkeleton />}

      {!loading && error?.status === 404 && (
        <Card className="mx-auto max-w-lg space-y-4 py-10 text-center">
          <h1 className="font-heading text-xl font-bold text-text">
            Offre introuvable
          </h1>
          <p className="text-sm text-muted">
            Cette offre n&apos;existe pas ou n&apos;est plus disponible.
          </p>
          <Button to="/offers">Voir toutes les offres</Button>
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

      {!loading && !error && offer && (
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar initials={getInitials(companyName)} variant="sky" />
                <div>
                  <p className="text-sm font-semibold text-text">
                    {companyName}
                  </p>
                  {offer.company?.city && (
                    <p className="text-xs text-muted">{offer.company.city}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge>{offer.type === 'PFE' ? 'PFE' : 'Stage'}</Badge>
                {restrictedUniversities.length > 0 && (
                  <Badge className="border-transparent bg-sky text-status-recue-text">
                    Universités partenaires
                  </Badge>
                )}
              </div>

              <h1 className="font-heading text-2xl font-bold text-text sm:text-3xl">
                {offer.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                {offer.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{offer.location}</span>
                  </span>
                )}
                {durationLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{durationLabel}</span>
                  </span>
                )}
                {deadlineLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{deadlineLabel}</span>
                  </span>
                )}
                {relativeDate && <span>Publiée : {relativeDate}</span>}
              </div>
            </div>

            <Card className="space-y-3">
              <h2 className="font-heading text-lg font-semibold text-text">
                Description
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-text">
                {offer.description}
              </p>
            </Card>

            {skills.length > 0 && (
              <Card className="space-y-3">
                <h2 className="font-heading text-lg font-semibold text-text">
                  Compétences requises
                </h2>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <SkillChip key={skill}>{skill}</SkillChip>
                  ))}
                </div>
              </Card>
            )}

            {user?.role === 'STUDENT' &&
              offer.match &&
              offer.match.score !== null &&
              offer.match.score !== undefined &&
              skills.length > 0 && (
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-semibold text-text">
                      Votre compatibilité
                    </h2>
                    <CompatBadge score={offer.match.score} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold tracking-wider text-accent-text uppercase">
                        Compétences que vous avez
                      </h3>
                      {offer.match.matched?.length > 0 ? (
                        <ul className="space-y-1.5">
                          {offer.match.matched.map((skill) => (
                            <li
                              key={skill}
                              className="flex items-center gap-2 text-sm text-text"
                            >
                              <Check
                                className="h-4 w-4 shrink-0 text-accent-text"
                                aria-hidden="true"
                              />
                              <span>{skill}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted">
                          Aucune pour le moment.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
                        Compétences à acquérir
                      </h3>
                      {offer.match.missing?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {offer.match.missing.map((skill) => (
                            <SkillChip key={skill}>{skill}</SkillChip>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted">
                          Vous avez toutes les compétences demandées.
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              )}

            {restrictedUniversities.length > 0 && (
              <Card className="space-y-3">
                <h2 className="font-heading text-lg font-semibold text-text">
                  Universités concernées
                </h2>
                <ul className="list-inside list-disc space-y-1 text-sm text-muted">
                  {restrictedUniversities.map((uni) => (
                    <li key={uni.id}>{uni.name}</li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          <aside className="w-full lg:sticky lg:top-24 lg:w-80 lg:shrink-0">
            <Card className="space-y-5">
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold text-text">
                  Postuler
                </h2>
                <p className="text-sm font-medium text-text">{companyName}</p>
                {offer.company?.city && (
                  <p className="text-xs text-muted">{offer.company.city}</p>
                )}
                {isSafeHttpUrl(offer.company?.website) && (
                  <a
                    href={offer.company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-accent-text hover:underline"
                  >
                    <span>Site web de l&apos;entreprise</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              {renderApplyActionArea()}
            </Card>
          </aside>
        </div>
      )}

      {offer && (
        <ApplyDialog
          open={dialogOpen}
          offerTitle={offer.title}
          companyName={companyName}
          submitting={submitting}
          error={applyError}
          onClose={() => {
            if (!submitting) {
              setDialogOpen(false);
            }
          }}
          onSubmit={handleApplySubmit}
        />
      )}
    </div>
  );
}
