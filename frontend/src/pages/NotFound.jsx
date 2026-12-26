import { SearchX } from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';

// 404 error page displayed for unknown routes.
export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="space-y-6 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky text-primary">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <PageHeader
          eyebrow="ERREUR 404"
          title="Page introuvable"
          subtitle="La page que vous recherchez n'existe pas ou a été déplacée."
        />
        <Button to="/">Retour à l&apos;accueil</Button>
      </Card>
    </div>
  );
}
