import { Building2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchMyCompanyProfile } from '../../api/companies';
import { createOffer } from '../../api/offers';
import { fetchUniversities } from '../../api/reference';
import Alert from '../../components/Alert';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import OfferForm from '../../components/OfferForm';
import PageHeader from '../../components/PageHeader';
import { useApi } from '../../hooks/useApi';

// Company offer creation page checking company profile first and loading universities.
export default function PublishOffer() {
  const navigate = useNavigate();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Publier une offre — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const profileApi = useApi((signal) => fetchMyCompanyProfile(signal), []);
  const universitiesApi = useApi((signal) => fetchUniversities(signal), []);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const universities = useMemo(
    () => (Array.isArray(universitiesApi.data) ? universitiesApi.data : []),
    [universitiesApi.data],
  );

  const loading = profileApi.loading || universitiesApi.loading;
  const loadError = profileApi.error || universitiesApi.error;

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError(null);
    try {
      await createOffer(payload);
      navigate('/company/offers', {
        state: { notice: 'Votre offre a été publiée.' },
      });
    } catch (error) {
      const msg = error?.message || "Impossible de publier l'offre.";
      const showProfileLink =
        error?.status === 409 && msg.toLowerCase().includes('profil');
      setServerError(
        showProfileLink ? (
          <>
            <p>{msg}</p>
            <p>
              <Link to="/company/profile" className="font-semibold underline">
                Compléter le profil entreprise
              </Link>
            </p>
          </>
        ) : (
          msg
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Publier une offre"
        subtitle="Décrivez le poste, les compétences attendues et les universités ciblées."
      />

      <ColdStartNotice
        visible={loading && (profileApi.slow || universitiesApi.slow)}
      />

      {loading && (
        <div
          aria-hidden="true"
          className="h-96 animate-pulse rounded-2xl border border-border bg-surface p-6"
        />
      )}

      {!loading && loadError && (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{loadError.message}</span>
          <Button
            variant="secondary"
            onClick={() => {
              profileApi.reload();
              universitiesApi.reload();
            }}
          >
            Réessayer
          </Button>
        </Alert>
      )}

      {!loading && !loadError && !profileApi.data && (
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
                Un profil entreprise est requis avant de pouvoir publier une
                offre.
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

      {!loading && !loadError && profileApi.data && (
        <Card className="max-w-3xl">
          <OfferForm
            universities={universities}
            submitLabel="Publier l'offre"
            onSubmit={handleSubmit}
            submitting={submitting}
            serverError={serverError}
          />
        </Card>
      )}
    </div>
  );
}
