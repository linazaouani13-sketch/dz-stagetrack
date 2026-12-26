import Card from '../components/Card';
import PageHeader from '../components/PageHeader';

// Temporary placeholder page for routes that will be implemented in upcoming tasks.
export default function PlaceholderPage({ eyebrow, title }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader eyebrow={eyebrow} title={title} />
      <Card>
        <p className="text-sm text-muted">Cette page arrive bientôt.</p>
      </Card>
    </div>
  );
}
