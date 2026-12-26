import PageHeader from '../components/PageHeader';

export default function PlaceholderPage({ title }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <PageHeader title={title} />
      <p className="text-sm text-muted">Cette page arrive bientôt.</p>
    </section>
  );
}
