import { Building2, Plus } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchCompanyStats } from '../../api/companies';
import Alert from '../../components/Alert';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { useApi } from '../../hooks/useApi';
import { STATUS_LABELS, STATUS_ORDER } from '../../utils/applications';
import { formatRelativeDate } from '../../utils/format';

const STATUS_BAR_CLASS = {
  RECUE: 'bg-status-recue-text',
  EN_ETUDE: 'bg-status-etude-text',
  ENTRETIEN: 'bg-status-entretien-text',
  ACCEPTEE: 'bg-status-acceptee-text',
  REFUSEE: 'bg-status-refusee-text',
};

function formatDayShort(isoDate) {
  const [year, month, day] = String(isoDate).split('-').map(Number);
  if (!year || !month || !day) {
    return isoDate;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    timeZone: 'UTC',
  })
    .format(date)
    .replace('.', '');
}

function OverviewSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-24 rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-border bg-surface" />
        <div className="h-64 rounded-2xl border border-border bg-surface" />
      </div>
      <div className="h-56 rounded-2xl border border-border bg-surface" />
    </div>
  );
}

// Company dashboard displaying offer/application stats, 7-day activity chart, and recent applications.
export default function CompanyOverview() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Vue d'ensemble — DZ-StageTrack";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const { data, error, loading, slow, reload } = useApi(
    (signal) => fetchCompanyStats(signal),
    [],
  );

  const isMissingProfile = error?.status === 409;
  const byStatus = data?.by_status || {};
  const maxStatusCount = Math.max(
    1,
    ...STATUS_ORDER.map((status) => byStatus[status] || 0),
  );
  const last7Days = Array.isArray(data?.last_7_days) ? data.last_7_days : [];
  const maxDayCount = Math.max(1, ...last7Days.map((item) => item.count || 0));
  const recentApps = Array.isArray(data?.recent_applications)
    ? data.recent_applications
    : [];

  const statusSummaryLabel = STATUS_ORDER.map(
    (status) => `${STATUS_LABELS[status]} : ${byStatus[status] || 0}`,
  ).join(', ');

  const daysSummaryLabel = last7Days
    .map((item) => `${formatDayShort(item.date)} : ${item.count}`)
    .join(', ');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Vue d'ensemble"
        subtitle="Suivez vos offres publiées et l'activité de vos candidatures."
        actions={
          <Button to="/company/publish">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Publier une offre</span>
          </Button>
        }
      />

      <ColdStartNotice visible={loading && slow} />

      {loading && <OverviewSkeleton />}

      {!loading && isMissingProfile && (
        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <Building2
              className="mt-0.5 h-5 w-5 shrink-0 text-accent-text"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold text-text">
                Complétez d&apos;abord le profil de votre entreprise.
              </h2>
              <p className="text-sm text-muted">
                Vous devez renseigner le profil de votre entreprise avant
                d&apos;accéder aux statistiques.
              </p>
            </div>
          </div>
          <div>
            <Button to="/company/profile" arrow>
              Compléter mon profil entreprise
            </Button>
          </div>
        </Card>
      )}

      {!loading && error && !isMissingProfile && (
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
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-xs font-medium text-muted">Offres ouvertes</p>
              <p className="mt-1 font-heading text-2xl font-bold text-text">
                {data.open_offers}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-muted">Offres fermées</p>
              <p className="mt-1 font-heading text-2xl font-bold text-text">
                {data.closed_offers}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-muted">
                Candidatures reçues
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-text">
                {data.total_applications}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-muted">À traiter</p>
              <p className="mt-1 font-heading text-2xl font-bold text-text">
                {byStatus.RECUE || 0}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Répartition des candidatures
              </h2>

              <div
                role="img"
                aria-label={`Répartition des candidatures : ${statusSummaryLabel}`}
                className="space-y-3"
              >
                {STATUS_ORDER.map((status) => {
                  const count = byStatus[status] || 0;
                  const widthPercent =
                    data.total_applications > 0
                      ? Math.round((count / maxStatusCount) * 100)
                      : 0;

                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-text">
                          {STATUS_LABELS[status]}
                        </span>
                        <span className="font-semibold text-muted">
                          {count}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                        <div
                          className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${STATUS_BAR_CLASS[status]}`}
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <table className="sr-only">
                <caption>Répartition des candidatures par statut</caption>
                <thead>
                  <tr>
                    <th>Statut</th>
                    <th>Nombre</th>
                  </tr>
                </thead>
                <tbody>
                  {STATUS_ORDER.map((status) => (
                    <tr key={status}>
                      <td>{STATUS_LABELS[status]}</td>
                      <td>{byStatus[status] || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-heading text-lg font-bold text-text">
                Activité des 7 derniers jours
              </h2>

              <div
                role="img"
                aria-label={`Activité des 7 derniers jours : ${daysSummaryLabel}`}
                className="grid h-44 grid-cols-7 items-end gap-2 pt-4"
              >
                {last7Days.map((item) => {
                  const heightPercent =
                    item.count > 0
                      ? Math.max(
                          12,
                          Math.round((item.count / maxDayCount) * 100),
                        )
                      : 4;

                  return (
                    <div
                      key={item.date}
                      className="flex h-full flex-col items-center justify-end gap-1.5"
                    >
                      <span className="text-xs font-semibold text-text">
                        {item.count}
                      </span>
                      <div className="flex h-28 w-full items-end justify-center">
                        <div
                          className={`w-full max-w-8 rounded-t-lg transition-all duration-300 motion-reduce:transition-none ${
                            item.count > 0 ? 'bg-accent' : 'bg-border'
                          }`}
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted capitalize">
                        {formatDayShort(item.date)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <table className="sr-only">
                <caption>Candidatures reçues sur les 7 derniers jours</caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Candidatures</th>
                  </tr>
                </thead>
                <tbody>
                  {last7Days.map((item) => (
                    <tr key={item.date}>
                      <td>{item.date}</td>
                      <td>{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <Card className="space-y-4">
            <h2 className="font-heading text-lg font-bold text-text">
              Candidatures récentes
            </h2>

            {recentApps.length === 0 ? (
              <p className="text-sm text-muted">
                Aucune candidature pour l&apos;instant.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {recentApps.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/company/candidates/${item.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-1 transition hover:bg-bg"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">
                          {item.student_name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {item.offer_title} ·{' '}
                          {formatRelativeDate(item.applied_at)}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
