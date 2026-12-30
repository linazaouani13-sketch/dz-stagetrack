import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyApplications } from '../api/applications';
import { fetchOffers } from '../api/offers';
import { fetchMyCv, fetchMyProfile, fetchMySkills } from '../api/students';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import OfferCard from '../components/OfferCard';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import {
  STATUS_LABELS,
  STATUS_ORDER,
  countByStatus,
} from '../utils/applications';
import {
  profileChecklist,
  recentUpdates,
  recommendOffers,
} from '../utils/dashboard';
import { formatRelativeDate } from '../utils/format';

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
  }).format(date);
}

// Student overview dashboard showing application counts, profile checklist, recent activity, and recommended offers.
export default function Dashboard() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Vue d'ensemble — DZ-StageTrack";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const profileApi = useApi((signal) => fetchMyProfile(signal), []);
  const hasProfile = Boolean(profileApi.data);

  const skillsApi = useApi(
    (signal) => (hasProfile ? fetchMySkills(signal) : Promise.resolve(null)),
    [hasProfile],
  );
  const cvApi = useApi(
    (signal) => (hasProfile ? fetchMyCv(signal) : Promise.resolve(null)),
    [hasProfile],
  );
  const appsApi = useApi(
    (signal) =>
      hasProfile
        ? fetchMyApplications({ limit: 50, offset: 0 }, signal)
        : Promise.resolve(null),
    [hasProfile],
  );
  const offersApi = useApi(
    (signal) => fetchOffers({ limit: 50, offset: 0 }, signal),
    [],
  );

  const applications = useMemo(
    () => (Array.isArray(appsApi.data?.items) ? appsApi.data.items : []),
    [appsApi.data],
  );
  const totalApplications = appsApi.data?.total ?? applications.length;
  const counts = useMemo(() => countByStatus(applications), [applications]);
  const latestApps = useMemo(() => applications.slice(0, 3), [applications]);
  const updates = useMemo(() => recentUpdates(applications, 5), [applications]);

  const checklist = useMemo(
    () =>
      profileChecklist({
        profile: profileApi.data,
        skills: skillsApi.data,
        cv: cvApi.data,
      }),
    [profileApi.data, skillsApi.data, cvApi.data],
  );

  const recommended = useMemo(() => {
    const offers = Array.isArray(offersApi.data?.items)
      ? offersApi.data.items
      : [];
    const appliedIds = new Set(
      applications.map((app) => app.offer?.id).filter(Boolean),
    );
    return recommendOffers(offers, appliedIds, 3);
  }, [offersApi.data, applications]);

  const firstName = profileApi.data?.first_name;
  const pageTitle = firstName ? `Bonjour ${firstName}` : 'Bonjour et bienvenue';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="MON ESPACE"
        title={pageTitle}
        subtitle="Voici où en sont vos candidatures."
      />

      <ColdStartNotice
        visible={
          (profileApi.loading && profileApi.slow) ||
          (appsApi.loading && appsApi.slow) ||
          (offersApi.loading && offersApi.slow)
        }
      />

      {/* Block (a): Application counts */}
      <section aria-label="Résumé des candidatures" className="space-y-3">
        {appsApi.loading && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className="h-20 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        )}

        {!appsApi.loading && appsApi.error && (
          <Alert
            variant="error"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span>{appsApi.error.message}</span>
            <Button variant="secondary" onClick={appsApi.reload}>
              Réessayer
            </Button>
          </Alert>
        )}

        {!appsApi.loading && !appsApi.error && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <Link
              to="/applications"
              className="rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:border-accent/50"
            >
              <p className="text-xs font-medium text-muted">Total</p>
              <p className="mt-1 font-heading text-2xl font-bold text-text">
                {totalApplications}
              </p>
            </Link>
            {STATUS_ORDER.map((status) => (
              <Link
                key={status}
                to="/applications"
                className="rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:border-accent/50"
              >
                <p className="text-xs font-medium text-muted">
                  {STATUS_LABELS[status]}
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-text">
                  {counts[status]}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Block (b): Profile checklist */}
        <Card className="space-y-4 lg:col-span-1">
          <h2 className="font-heading text-lg font-bold text-text">
            Votre profil
          </h2>

          {profileApi.loading && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Spinner size="sm" />
              <span>Chargement du profil...</span>
            </div>
          )}

          {!profileApi.loading && profileApi.error && (
            <Alert variant="error" className="space-y-2">
              <p>{profileApi.error.message}</p>
              <Button variant="secondary" onClick={profileApi.reload}>
                Réessayer
              </Button>
            </Alert>
          )}

          {!profileApi.loading && !profileApi.error && !hasProfile && (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Créez votre profil pour pouvoir postuler.
              </p>
              <Button to="/profile" arrow>
                Créer mon profil
              </Button>
            </div>
          )}

          {!profileApi.loading && !profileApi.error && hasProfile && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>Progression</span>
                  <span>
                    {checklist.doneCount} sur {checklist.totalCount} étapes
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Complétion du profil"
                  aria-valuenow={checklist.doneCount}
                  aria-valuemin={0}
                  aria-valuemax={checklist.totalCount}
                  className="h-2 w-full overflow-hidden rounded-full bg-bg"
                >
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300 motion-reduce:transition-none"
                    style={{
                      width: `${(checklist.doneCount / checklist.totalCount) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <ul className="space-y-2">
                {checklist.items.map((item) => (
                  <li key={item.key}>
                    <Link
                      to={item.to}
                      className="flex items-center gap-2 text-sm text-text hover:text-accent-text"
                    >
                      {item.done ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-4 w-4 shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={item.done ? 'text-muted line-through' : ''}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {/* Block (c) & (d): Recent applications & updates */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold text-text">
                Candidatures récentes
              </h2>
              <Link
                to="/applications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
              >
                <span>Voir toutes mes candidatures</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {appsApi.loading && (
              <div className="flex items-center gap-2 text-sm text-muted">
                <Spinner size="sm" />
                <span>Chargement...</span>
              </div>
            )}

            {!appsApi.loading && !appsApi.error && latestApps.length === 0 && (
              <p className="text-sm text-muted">
                Aucune candidature envoyée pour l&apos;instant.
              </p>
            )}

            {!appsApi.loading && !appsApi.error && latestApps.length > 0 && (
              <ul className="divide-y divide-border">
                {latestApps.map((app) => (
                  <li
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {app.offer?.title}
                      </p>
                      <p className="text-xs text-muted">
                        {app.offer?.company_name} ·{' '}
                        {formatRelativeDate(app.applied_at)}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-bold text-text">
              Mises à jour récentes
            </h2>

            {!appsApi.loading && !appsApi.error && updates.length === 0 && (
              <p className="text-sm text-muted">
                Aucune mise à jour pour l&apos;instant.
              </p>
            )}

            {!appsApi.loading && !appsApi.error && updates.length > 0 && (
              <ul className="divide-y divide-border">
                {updates.map((app) => (
                  <li
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="text-text">
                      <span className="font-semibold">{app.offer?.title}</span>
                      {' · '}
                      <span className="text-muted">
                        {app.offer?.company_name}
                      </span>
                      {' : '}
                      <span className="font-medium">
                        {STATUS_LABELS[app.status] || app.status}
                      </span>
                    </span>
                    <span className="text-xs text-muted">
                      {formatShortDate(app.updated_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Block (e): Compatible offers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-bold text-text">
              Offres compatibles avec votre profil
            </h2>
            <p className="text-xs text-muted">
              Parmi les offres les plus récentes.
            </p>
          </div>
          <Link
            to="/offers"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
          >
            <span>Parcourir toutes les offres</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {offersApi.loading && (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="h-52 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        )}

        {!offersApi.loading && offersApi.error && (
          <Alert
            variant="error"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span>{offersApi.error.message}</span>
            <Button variant="secondary" onClick={offersApi.reload}>
              Réessayer
            </Button>
          </Alert>
        )}

        {!offersApi.loading && !offersApi.error && recommended.length === 0 && (
          <Card>
            <p className="text-sm text-muted">
              Ajoutez des compétences à votre profil pour voir des offres
              compatibles.
            </p>
          </Card>
        )}

        {!offersApi.loading && !offersApi.error && recommended.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {recommended.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
