import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

export default function Forbidden() {
  return (
    <section className="mx-auto max-w-lg rounded-xl border border-border bg-surface p-6 text-center shadow-sm sm:p-8">
      <PageHeader
        title="Accès refusé (403)"
        subtitle="Vous n'avez pas les droits nécessaires pour accéder à cette page."
      />
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover"
      >
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
