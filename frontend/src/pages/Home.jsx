import { Link } from 'react-router-dom';
import ColdStartNotice from '../components/ColdStartNotice';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import { apiGet } from '../api/client';
import { useApi } from '../hooks/useApi';

export default function Home() {
  const { data, error, loading, slow } = useApi(
    (signal) => apiGet('/health', { auth: false, signal }),
    [],
  );

  const isOnline = !loading && !error && Boolean(data);

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-10">
        <PageHeader
          title="Bienvenue sur DZ-StageTrack"
          subtitle="La plateforme qui connecte les étudiants algériens en informatique avec les entreprises proposant des stages et des PFE."
        />

        <div className="flex flex-wrap gap-3">
          <Link
            to="/offers"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none"
          >
            Trouver un stage
          </Link>
          <Link
            to="/register?role=company"
            className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text transition hover:bg-bg focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none"
          >
            Je suis une entreprise
          </Link>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-surface p-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium text-text">API :</span>
          {loading ? (
            <span className="inline-flex items-center gap-2 text-muted">
              <Spinner size="sm" />
              Vérification en cours…
            </span>
          ) : isOnline ? (
            <span className="rounded-md bg-success-bg px-2.5 py-0.5 font-medium text-success">
              en ligne
            </span>
          ) : (
            <span className="rounded-md bg-error-bg px-2.5 py-0.5 font-medium text-error">
              hors ligne
            </span>
          )}
        </div>

        <ColdStartNotice visible={loading && slow} />
      </section>
    </div>
  );
}
