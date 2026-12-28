import { Briefcase, RefreshCw, Search, User } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchMyApplications } from '../api/applications';
import { ApiError } from '../api/client';
import Alert from '../components/Alert';
import ApplicationListItem from '../components/ApplicationListItem';
import ApplicationTimeline from '../components/ApplicationTimeline';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import {
  STATUS_LABELS,
  STATUS_ORDER,
  countByStatus,
  filterApplications,
} from '../utils/applications';
import { getInitials } from '../utils/format';

const STATUS_DOT_CLASS = {
  RECUE: 'bg-status-recue-text',
  EN_ETUDE: 'bg-status-etude-text',
  ENTRETIEN: 'bg-status-entretien-text',
  ACCEPTEE: 'bg-status-acceptee-text',
  REFUSEE: 'bg-status-refusee-text',
};

function ApplicationsSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {STATUS_ORDER.map((status) => (
          <div
            key={status}
            className="h-24 rounded-2xl border border-border bg-surface p-4"
          />
        ))}
      </div>
      <div className="h-12 rounded-xl border border-border bg-surface" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl border border-border bg-surface lg:col-span-5" />
        <div className="h-96 rounded-2xl border border-border bg-surface lg:col-span-7" />
      </div>
    </div>
  );
}

// Student applications tracking page with status count filters, search, master-detail list, and timeline.
export default function Applications() {
  const detailRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Mes candidatures — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const { data, error, loading, slow, reload } = useApi(
    (signal) => fetchMyApplications({ limit: 50, offset: 0 }, signal),
    [],
  );

  const items = useMemo(() => data?.items || [], [data]);
  const total = data?.total ?? items.length;
  const counts = useMemo(() => countByStatus(items), [items]);

  const filteredItems = useMemo(
    () => filterApplications(items, { status: statusFilter, query }),
    [items, statusFilter, query],
  );

  const selectedApplication = useMemo(() => {
    if (filteredItems.length === 0) {
      return null;
    }
    return (
      filteredItems.find((item) => item.id === selectedId) || filteredItems[0]
    );
  }, [filteredItems, selectedId]);

  const hasActiveFilter = Boolean(statusFilter || query.trim());

  function handleResetFilters() {
    setStatusFilter(null);
    setQuery('');
  }

  function handleSelectApplication(id) {
    setSelectedId(id);
    if (window.innerWidth < 1024) {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const countText =
    filteredItems.length === 1
      ? '1 candidature'
      : `${filteredItems.length} candidatures`;

  const isNoProfile = error instanceof ApiError && error.status === 409;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SUIVI DE VOS CANDIDATURES"
        title="Mes candidatures"
        subtitle="Chaque réponse, chaque entretien et chaque décision, rassemblés dans un suivi simple."
        actions={
          <>
            {!isNoProfile && (
              <Button
                variant="secondary"
                onClick={reload}
                disabled={loading}
                className="min-h-11 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  {loading ? (
                    <Spinner size="sm" />
                  ) : (
                    <RefreshCw
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>Actualiser</span>
                </span>
              </Button>
            )}
            <Button to="/offers">Trouver une autre opportunité</Button>
          </>
        }
      />

      <ColdStartNotice visible={loading && slow} />

      {isNoProfile && (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky text-primary">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-lg font-semibold text-text">
            Complétez votre profil pour suivre vos candidatures.
          </h2>
          <p className="max-w-md text-sm text-muted">
            Vous devez créer votre profil étudiant avant de postuler à une
            offre.
          </p>
          <Button to="/profile">Compléter mon profil</Button>
        </Card>
      )}

      {error && !isNoProfile && (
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

      {loading && !data && !error && <ApplicationsSkeleton />}

      {!error && data && items.length === 0 && (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky text-primary">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-text">
            Vous n&apos;avez pas encore postulé.
          </p>
          <Button to="/offers">Découvrir les offres</Button>
        </Card>
      )}

      {!error && data && items.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {STATUS_ORDER.map((status) => {
              const isActive = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    setStatusFilter((prev) => (prev === status ? null : status))
                  }
                  className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left shadow-xs transition ${
                    isActive
                      ? 'border-accent bg-accent-soft/40'
                      : 'border-border bg-surface hover:bg-bg'
                  }`}
                >
                  <span className="font-heading text-2xl font-bold text-text">
                    {counts[status]}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT_CLASS[status]}`}
                    />
                    <span>{STATUS_LABELS[status]}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <Input
              label="Rechercher une candidature"
              icon={Search}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par poste ou entreprise..."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p aria-live="polite" className="font-medium text-muted">
                {countText}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-accent-text hover:underline"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <Card className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="text-sm font-medium text-text">
                Aucune candidature ne correspond à votre recherche.
              </p>
              <Button variant="secondary" onClick={handleResetFilters}>
                Réinitialiser
              </Button>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <Card className="overflow-hidden p-0 lg:col-span-5">
                <div className="border-b border-border px-4 py-3">
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    {countText}
                  </p>
                </div>
                <div>
                  {filteredItems.map((application) => (
                    <ApplicationListItem
                      key={application.id}
                      application={application}
                      selected={selectedApplication?.id === application.id}
                      onSelect={handleSelectApplication}
                    />
                  ))}
                </div>
              </Card>

              <div ref={detailRef} className="lg:col-span-7">
                {selectedApplication && (
                  <Card className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                      <div className="flex items-start gap-3">
                        <Avatar
                          initials={getInitials(
                            selectedApplication.offer?.company_name,
                          )}
                          variant="sky"
                        />
                        <div className="space-y-1">
                          <h2 className="font-heading text-xl font-bold text-text">
                            {selectedApplication.offer?.title}
                          </h2>
                          <p className="text-sm text-muted">
                            {selectedApplication.offer?.company_city
                              ? `${selectedApplication.offer.company_name} · ${selectedApplication.offer.company_city}`
                              : selectedApplication.offer?.company_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>
                          {selectedApplication.offer?.type === 'PFE'
                            ? 'PFE'
                            : 'Stage'}
                        </Badge>
                        <StatusBadge status={selectedApplication.status} />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-heading text-sm font-semibold text-text">
                        Progression de votre candidature
                      </h3>
                      <ApplicationTimeline
                        status={selectedApplication.status}
                        appliedAt={selectedApplication.applied_at}
                        updatedAt={selectedApplication.updated_at}
                      />
                    </div>

                    {selectedApplication.message &&
                      selectedApplication.message.trim() && (
                        <div className="space-y-2 border-t border-border pt-4">
                          <h3 className="font-heading text-sm font-semibold text-text">
                            Votre message
                          </h3>
                          <p className="text-sm leading-relaxed whitespace-pre-line text-muted">
                            {selectedApplication.message}
                          </p>
                        </div>
                      )}

                    <div className="border-t border-border pt-4">
                      <Button
                        to={`/offers/${selectedApplication.offer?.id}`}
                        arrow
                      >
                        Voir l&apos;offre
                      </Button>
                    </div>
                  </Card>
                )}
              </div>
            </div>
          )}

          {total > items.length && (
            <p className="text-xs text-muted">
              Affichage des 50 candidatures les plus récentes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
