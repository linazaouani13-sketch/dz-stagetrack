import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Plus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { fetchMyOffers, setOfferStatus } from '../../api/offers';
import Alert from '../../components/Alert';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import Dialog from '../../components/Dialog';
import OfferStatusBadge from '../../components/OfferStatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import SkillChip from '../../components/SkillChip';
import { useApi } from '../../hooks/useApi';
import { OFFER_TYPE_LABELS } from '../../utils/companyOffers';
import { formatDeadline, formatDuration } from '../../utils/format';

const PAGE_SIZE = 12;

function CompanyOffersSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4 animate-pulse">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-44 rounded-2xl border border-border bg-surface p-6"
        />
      ))}
    </div>
  );
}

// Company offers management list with pagination, status toggle confirmation, and links to edit/candidates.
export default function CompanyOffers() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const offset = (page - 1) * PAGE_SIZE;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Mes offres — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const { data, error, loading, slow, reload } = useApi(
    (signal) => fetchMyOffers({ limit: PAGE_SIZE, offset }, signal),
    [offset],
  );

  const [statusTarget, setStatusTarget] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [dialogError, setDialogError] = useState(null);
  const [statusNotice, setStatusNotice] = useState(
    () => location.state?.notice || null,
  );

  const items = Array.isArray(data?.items) ? data.items : [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function handlePageChange(nextPage) {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget || togglingStatus) {
      return;
    }
    const nextStatus = statusTarget.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    setTogglingStatus(true);
    setDialogError(null);
    try {
      await setOfferStatus(statusTarget.id, nextStatus);
      setStatusTarget(null);
      setStatusNotice(
        nextStatus === 'CLOSED'
          ? 'Offre fermée. Elle ne sera plus visible par les étudiants.'
          : 'Offre rouverte. Elle est de nouveau visible par les étudiants.',
      );
      reload();
    } catch (err) {
      setDialogError(
        err?.message || "Impossible de modifier le statut de l'offre.",
      );
    } finally {
      setTogglingStatus(false);
    }
  }

  const isMissingProfile = error?.status === 409;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Mes offres"
        subtitle="Gérez la visibilité de vos offres de stage et de PFE."
        actions={
          <Button to="/company/publish">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Publier une offre</span>
          </Button>
        }
      />

      <ColdStartNotice visible={loading && slow} />

      <div aria-live="polite">
        {statusNotice && <Alert variant="success">{statusNotice}</Alert>}
      </div>

      {loading && <CompanyOffersSkeleton />}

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
                Vous devez renseigner les informations de votre entreprise avant
                de gérer ou publier des offres.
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

      {!loading && !error && items.length === 0 && (
        <Card className="space-y-4 text-center">
          <Briefcase
            className="mx-auto h-8 w-8 text-muted"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-text">
            Vous n&apos;avez pas encore publié d&apos;offre.
          </p>
          <div>
            <Button to="/company/publish" arrow>
              Publier ma première offre
            </Button>
          </div>
        </Card>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-4">
          {items.map((offer) => {
            const visibleSkills = Array.isArray(offer.skills)
              ? offer.skills.slice(0, 5)
              : [];
            const extraSkillsCount = Array.isArray(offer.skills)
              ? Math.max(0, offer.skills.length - 5)
              : 0;
            const restricted = Array.isArray(offer.restricted_universities)
              ? offer.restricted_universities
              : [];
            const durationText = formatDuration(offer.duration_months);
            const deadlineText = formatDeadline(offer.deadline);

            return (
              <Card key={offer.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <OfferStatusBadge status={offer.status} />
                      <Badge>
                        {OFFER_TYPE_LABELS[offer.type] || offer.type}
                      </Badge>
                    </div>
                    <h2 className="font-heading text-lg font-bold text-text">
                      {offer.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      to={`/company/offers/${offer.id}/edit`}
                      state={{ offer }}
                      className="min-h-10 px-3.5 py-1.5 text-xs"
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setDialogError(null);
                        setStatusTarget(offer);
                      }}
                      className="min-h-10 px-3.5 py-1.5 text-xs"
                    >
                      {offer.status === 'OPEN'
                        ? "Fermer l'offre"
                        : "Rouvrir l'offre"}
                    </Button>
                    <Link
                      to={`/company/candidates?offer=${offer.id}`}
                      className="px-2 py-1.5 text-xs font-semibold text-accent-text hover:underline"
                    >
                      Voir les candidatures
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                  {offer.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{offer.location}</span>
                    </span>
                  )}
                  {durationText && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{durationText}</span>
                    </span>
                  )}
                  {deadlineText && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{deadlineText}</span>
                    </span>
                  )}
                </div>

                {visibleSkills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {visibleSkills.map((skill) => (
                      <SkillChip key={skill}>{skill}</SkillChip>
                    ))}
                    {extraSkillsCount > 0 && (
                      <span className="text-xs font-medium text-muted">
                        +{extraSkillsCount}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-xs text-muted">
                  {restricted.length > 0
                    ? `Réservée à : ${restricted.map((u) => u.name).join(', ')}`
                    : 'Ouverte à toutes les universités'}
                </p>
              </Card>
            );
          })}

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}

      <Dialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'OPEN'
            ? "Fermer l'offre ?"
            : "Rouvrir l'offre ?"
        }
        onClose={() => {
          if (!togglingStatus) {
            setStatusTarget(null);
          }
        }}
        disableClose={togglingStatus}
      >
        <div className="space-y-4">
          {dialogError && <Alert variant="error">{dialogError}</Alert>}
          <p className="text-sm text-muted">
            {statusTarget?.status === 'OPEN'
              ? 'Cette offre ne sera plus visible par les étudiants. Les candidatures déjà reçues sont conservées.'
              : 'Cette offre sera de nouveau visible par les étudiants.'}
          </p>
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={togglingStatus}
              onClick={() => setStatusTarget(null)}
            >
              Annuler
            </Button>
            <Button
              loading={togglingStatus}
              onClick={handleConfirmStatusChange}
            >
              Confirmer
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
