import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchMyOffers, updateOffer } from '../../api/offers';
import { fetchUniversities } from '../../api/reference';
import Alert from '../../components/Alert';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import OfferForm from '../../components/OfferForm';
import PageHeader from '../../components/PageHeader';
import { useApi } from '../../hooks/useApi';
import { offerToForm } from '../../utils/companyOffers';

// Company offer edition page loading the offer from router state or GET /companies/me/offers.
export default function EditOffer() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const offerId = Number(id);
  const stateOffer =
    location.state?.offer?.id === offerId ? location.state.offer : null;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Modifier l'offre — DZ-StageTrack";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const offersApi = useApi(
    (signal) =>
      stateOffer
        ? Promise.resolve({ items: [stateOffer] })
        : fetchMyOffers({ limit: 50, offset: 0 }, signal),
    [offerId, Boolean(stateOffer)],
  );
  const universitiesApi = useApi((signal) => fetchUniversities(signal), []);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const offer = useMemo(() => {
    if (stateOffer) {
      return stateOffer;
    }
    const items = Array.isArray(offersApi.data?.items)
      ? offersApi.data.items
      : [];
    return items.find((item) => item.id === offerId) || null;
  }, [stateOffer, offersApi.data, offerId]);

  const universities = useMemo(
    () => (Array.isArray(universitiesApi.data) ? universitiesApi.data : []),
    [universitiesApi.data],
  );

  const loading = offersApi.loading || universitiesApi.loading;
  const loadError = offersApi.error || universitiesApi.error;

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError(null);
    try {
      await updateOffer(offerId, payload);
      navigate('/company/offers', {
        state: { notice: 'Offre mise à jour.' },
      });
    } catch (error) {
      if (error?.status === 404) {
        setServerError("Cette offre n'est plus disponible.");
      } else {
        setServerError(
          error?.message || "Impossible de mettre à jour l'offre.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Modifier l'offre"
        subtitle="Mettez à jour les détails, compétences ou universités ciblées."
      />

      <ColdStartNotice
        visible={loading && (offersApi.slow || universitiesApi.slow)}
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
              offersApi.reload();
              universitiesApi.reload();
            }}
          >
            Réessayer
          </Button>
        </Alert>
      )}

      {!loading && !loadError && !offer && (
        <Card className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-text">
            Offre introuvable.
          </h2>
          <p className="text-sm text-muted">
            Cette offre n&apos;existe pas ou n&apos;appartient pas à votre
            entreprise.
          </p>
          <div>
            <Button to="/company/offers" variant="secondary">
              Retour à mes offres
            </Button>
          </div>
        </Card>
      )}

      {!loading && !loadError && offer && (
        <Card className="max-w-3xl">
          <OfferForm
            key={offer.id}
            initialValues={offerToForm(offer)}
            universities={universities}
            submitLabel="Enregistrer les modifications"
            onSubmit={handleSubmit}
            submitting={submitting}
            serverError={serverError}
          />
        </Card>
      )}
    </div>
  );
}
