import { Building2, Inbox, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  fetchOfferApplications,
  updateApplicationStatus,
} from '../../api/applications';
import { fetchMyOffers } from '../../api/offers';
import Alert from '../../components/Alert';
import Button from '../../components/Button';
import CandidateCard from '../../components/CandidateCard';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import Dialog from '../../components/Dialog';
import OfferStatusBadge from '../../components/OfferStatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import Select from '../../components/Select';
import { useApi } from '../../hooks/useApi';
import { STATUS_LABELS, STATUS_ORDER } from '../../utils/applications';
import {
  fullName,
  needsConfirmation,
  pickDefaultOffer,
} from '../../utils/candidates';

const PAGE_SIZE = 12;

const FILTER_OPTIONS = [
  { value: '', label: 'Toutes' },
  ...STATUS_ORDER.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  })),
];

function CandidatesSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4 animate-pulse">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-48 rounded-2xl border border-border bg-surface p-6"
        />
      ))}
    </div>
  );
}

// Company candidates management page with offer selector, status filters, pagination, and transition actions.
export default function Candidates() {
  const [searchParams, setSearchParams] = useSearchParams();
  const offerParam = searchParams.get('offer');
  const rawStatus = searchParams.get('status') || '';
  const statusFilter = STATUS_ORDER.includes(rawStatus) ? rawStatus : '';
  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const offset = (page - 1) * PAGE_SIZE;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Candidatures — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const offersApi = useApi(
    (signal) => fetchMyOffers({ limit: 50, offset: 0 }, signal),
    [],
  );

  const offers = useMemo(
    () => (Array.isArray(offersApi.data?.items) ? offersApi.data.items : []),
    [offersApi.data],
  );

  const selectedOffer = useMemo(
    () => pickDefaultOffer(offers, offerParam),
    [offers, offerParam],
  );

  useEffect(() => {
    if (!selectedOffer) {
      return;
    }
    const targetId = String(selectedOffer.id);
    if (offerParam !== targetId) {
      const next = new URLSearchParams(searchParams);
      next.set('offer', targetId);
      setSearchParams(next, { replace: true });
    }
  }, [selectedOffer, offerParam, searchParams, setSearchParams]);

  const appsApi = useApi(
    (signal) =>
      selectedOffer
        ? fetchOfferApplications(
            selectedOffer.id,
            {
              status: statusFilter || undefined,
              limit: PAGE_SIZE,
              offset,
            },
            signal,
          )
        : Promise.resolve(null),
    [selectedOffer?.id, statusFilter, offset],
  );

  const [busyId, setBusyId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const applications = Array.isArray(appsApi.data?.items)
    ? appsApi.data.items
    : [];
  const total = appsApi.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function handleOfferChange(nextOfferId) {
    setFeedback(null);
    const next = new URLSearchParams(searchParams);
    next.set('offer', nextOfferId);
    next.delete('page');
    setSearchParams(next);
  }

  function handleStatusChange(nextStatus) {
    setFeedback(null);
    const next = new URLSearchParams(searchParams);
    if (nextStatus) {
      next.set('status', nextStatus);
    } else {
      next.delete('status');
    }
    next.delete('page');
    setSearchParams(next);
  }

  function handlePageChange(nextPage) {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) {
      next.set('page', String(nextPage));
    } else {
      next.delete('page');
    }
    setSearchParams(next);
  }

  async function performStatusChange(application, toStatus) {
    if (busyId !== null) {
      return;
    }
    setBusyId(application.id);
    setFeedback(null);

    const candidateName = fullName(application.student);
    try {
      await updateApplicationStatus(application.id, toStatus);
      setConfirmState(null);
      setFeedback({
        variant: 'success',
        message: `La candidature de ${candidateName} est passée à « ${STATUS_LABELS[toStatus]} ».`,
      });
      appsApi.reload();
    } catch (error) {
      setConfirmState(null);
      if (error?.status === 409) {
        setFeedback({
          variant: 'error',
          message: `${error.message}. La candidature a peut-être été modifiée entre-temps : la liste a été actualisée.`,
        });
        appsApi.reload();
      } else if (error?.status === 404) {
        setFeedback({
          variant: 'error',
          message: 'Candidature introuvable.',
        });
        appsApi.reload();
      } else {
        setFeedback({
          variant: 'error',
          message:
            error?.message ||
            'Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.',
        });
      }
    } finally {
      setBusyId(null);
    }
  }

  function handleAction(application, toStatus) {
    setFeedback(null);
    if (needsConfirmation(toStatus)) {
      setConfirmState({ application, toStatus });
      return;
    }
    performStatusChange(application, toStatus);
  }

  const isMissingProfile = offersApi.error?.status === 409;
  const isOfferNotFound = appsApi.error?.status === 404;
  const countLabel = total === 1 ? '1 candidature' : `${total} candidatures`;

  const confirmName = confirmState
    ? fullName(confirmState.application.student)
    : '';
  const confirmTitle =
    confirmState?.toStatus === 'ACCEPTEE'
      ? `Accepter la candidature de ${confirmName} ?`
      : `Refuser la candidature de ${confirmName} ?`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Candidatures reçues"
        subtitle="Consultez les profils et faites avancer chaque candidature."
      />

      <ColdStartNotice
        visible={
          (offersApi.loading && offersApi.slow) ||
          (appsApi.loading && appsApi.slow)
        }
      />

      {offersApi.loading && <CandidatesSkeleton />}

      {!offersApi.loading && isMissingProfile && (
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
                Vous devez renseigner le profil de votre entreprise avant de
                consulter les candidatures.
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

      {!offersApi.loading && offersApi.error && !isMissingProfile && (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{offersApi.error.message}</span>
          <Button variant="secondary" onClick={offersApi.reload}>
            Réessayer
          </Button>
        </Alert>
      )}

      {!offersApi.loading && !offersApi.error && offers.length === 0 && (
        <Card className="space-y-4 text-center">
          <Users className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
          <p className="text-sm font-medium text-text">
            Vous n&apos;avez pas encore publié d&apos;offre.
          </p>
          <div>
            <Button to="/company/publish" arrow>
              Publier une offre
            </Button>
          </div>
        </Card>
      )}

      {!offersApi.loading && !offersApi.error && selectedOffer && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Select
                  label="Offre"
                  value={String(selectedOffer.id)}
                  onChange={(e) => handleOfferChange(e.target.value)}
                >
                  {offers.map((offer) => (
                    <option key={offer.id} value={String(offer.id)}>
                      {offer.title}
                      {offer.status === 'CLOSED' ? ' (fermée)' : ''}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:pb-2">
                <OfferStatusBadge status={selectedOffer.status} />
              </div>
            </div>

            {selectedOffer.status === 'CLOSED' && (
              <p className="text-xs text-muted">
                Cette offre est fermée : vous pouvez toujours traiter les
                candidatures déjà reçues.
              </p>
            )}

            <div
              role="group"
              aria-label="Filtrer par statut"
              className="flex flex-wrap gap-2"
            >
              {FILTER_OPTIONS.map((option) => {
                const pressed = statusFilter === option.value;
                return (
                  <button
                    key={option.value || 'ALL'}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => handleStatusChange(option.value)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      pressed
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-surface text-text hover:bg-bg'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <div aria-live="polite" className="space-y-3">
            {!appsApi.loading && !appsApi.error && (
              <p className="text-sm font-medium text-muted">{countLabel}</p>
            )}
            {feedback && (
              <Alert variant={feedback.variant}>{feedback.message}</Alert>
            )}
          </div>

          {appsApi.loading && !appsApi.data && <CandidatesSkeleton />}

          {!appsApi.loading && isOfferNotFound && (
            <Card className="space-y-3">
              <p className="text-sm font-medium text-text">
                Cette offre est introuvable.
              </p>
              <div>
                <Link
                  to="/company/offers"
                  className="text-sm font-semibold text-accent-text hover:underline"
                >
                  Retour à mes offres
                </Link>
              </div>
            </Card>
          )}

          {!appsApi.loading && appsApi.error && !isOfferNotFound && (
            <Alert
              variant="error"
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <span>{appsApi.error.message}</span>
              <Button variant="secondary" onClick={appsApi.reload}>
                Réessayer
              </Button>
            </Alert>
          )}

          {!appsApi.loading && !appsApi.error && applications.length === 0 && (
            <Card className="space-y-3 text-center">
              <Inbox
                className="mx-auto h-8 w-8 text-muted"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-text">
                {statusFilter
                  ? 'Aucune candidature avec ce statut.'
                  : 'Aucune candidature pour cette offre.'}
              </p>
              {statusFilter && (
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => handleStatusChange('')}
                  >
                    Réinitialiser le filtre
                  </Button>
                </div>
              )}
            </Card>
          )}

          {!appsApi.error && applications.length > 0 && (
            <div
              className={`space-y-4 transition-opacity ${
                appsApi.loading ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {applications.map((application) => (
                <CandidateCard
                  key={application.id}
                  application={application}
                  onAction={handleAction}
                  busy={busyId === application.id}
                />
              ))}

              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      )}

      <Dialog
        open={Boolean(confirmState)}
        title={confirmTitle}
        onClose={() => {
          if (busyId === null) {
            setConfirmState(null);
          }
        }}
        disableClose={busyId !== null}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">Cette décision est définitive.</p>
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={busyId !== null}
              onClick={() => setConfirmState(null)}
            >
              Annuler
            </Button>
            <Button
              variant={
                confirmState?.toStatus === 'ACCEPTEE' ? 'accent' : 'primary'
              }
              loading={busyId !== null}
              onClick={() => {
                if (confirmState) {
                  performStatusChange(
                    confirmState.application,
                    confirmState.toStatus,
                  );
                }
              }}
              className={
                confirmState?.toStatus === 'REFUSEE'
                  ? 'bg-error hover:bg-error/90'
                  : ''
              }
            >
              Confirmer
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
