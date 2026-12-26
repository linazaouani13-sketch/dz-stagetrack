import { ShieldAlert } from 'lucide-react';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';

// 403 error page displayed when a user lacks permission for a route.
export default function Forbidden() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="space-y-6 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-error-soft text-error">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <PageHeader
          eyebrow="ERREUR 403"
          title="Accès refusé"
          subtitle="Vous n'avez pas les droits nécessaires pour accéder à cette page."
        />
        <Button to="/">Retour à l&apos;accueil</Button>
      </Card>
    </div>
  );
}
