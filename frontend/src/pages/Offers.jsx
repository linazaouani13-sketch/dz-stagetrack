import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchOffers } from '../api/offers';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import OfferCard from '../components/OfferCard';
import OfferFilters from '../components/OfferFilters';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';

const PAGE_SIZE = 12;

function OfferCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-xs"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-border" />
          <div className="space-y-2">
            <div className="h-3.5 w-32 rounded bg-border" />
            <div className="h-3 w-20 rounded bg-border" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded-full bg-border" />
          <div className="h-6 w-28 rounded-full bg-border" />
        </div>
        <div className="h-5 w-3/4 rounded bg-border" />
        <div className="h-3.5 w-1/2 rounded bg-border" />
        <div className="flex gap-1.5">
          <div className="h-5 w-14 rounded-full bg-border" />
          <div className="h-5 w-16 rounded-full bg-border" />
          <div className="h-5 w-12 rounded-full bg-border" />
        </div>
      </div>
      <div className="flex justify-between border-t border-border pt-3">
        <div className="h-3.5 w-28 rounded bg-border" />
        <div className="h-3.5 w-20 rounded bg-border" />
      </div>
    </div>
  );
}

// Public and student-aware offers catalog with URL-synced filters, debounced search, and pagination.
export default function Offers() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const resultsTopRef = useRef(null);

  const q = searchParams.get('q') || '';
  const type = searchParams.get('type') || '';
  const location = searchParams.get('location') || '';
  const skill = searchParams.get('skill') || '';
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [qInput, setQInput] = useState(q);
  const [locationInput, setLocationInput] = useState(location);
  const [skillInput, setSkillInput] = useState(skill);
  const [prevUrlFilters, setPrevUrlFilters] = useState({ q, location, skill });

  if (
    prevUrlFilters.q !== q ||
    prevUrlFilters.location !== location ||
    prevUrlFilters.skill !== skill
  ) {
    setPrevUrlFilters({ q, location, skill });
    setQInput(q);
    setLocationInput(location);
    setSkillInput(skill);
  }

  function updateFilters(updates, resetPage = true) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(updates)) {
        const cleaned = value ? String(value).trim() : '';
        if (cleaned) {
          next.set(key, cleaned);
        } else {
          next.delete(key);
        }
      }
      if (resetPage) {
        next.delete('page');
      }
      return next;
    });
  }

  useEffect(() => {
    if (qInput.trim() === q) {
      return;
    }
    const timer = setTimeout(() => {
      updateFilters({ q: qInput });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput]);

  useEffect(() => {
    if (locationInput.trim() === location) {
      return;
    }
    const timer = setTimeout(() => {
      updateFilters({ location: locationInput });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationInput]);

  useEffect(() => {
    if (skillInput.trim() === skill) {
      return;
    }
    const timer = setTimeout(() => {
      updateFilters({ skill: skillInput });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillInput]);

  const offset = (page - 1) * PAGE_SIZE;

  const { data, error, loading, slow, reload } = useApi(
    (signal) =>
      fetchOffers(
        { q, type, location, skill, limit: PAGE_SIZE, offset },
        signal,
      ),
    [q, type, location, skill, offset, user?.id],
  );

  const items = data?.items || [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeFilterCount = [type, location, skill].filter(Boolean).length;
  const hasAnyFilter = Boolean(q || type || location || skill);

  function handleResetFilters() {
    setQInput('');
    setLocationInput('');
    setSkillInput('');
    setSearchParams(new URLSearchParams());
  }

  function handlePageChange(nextPage) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }
      return next;
    });
    resultsTopRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  const countLabel =
    total === 1 ? '1 opportunité trouvée' : `${total} opportunités trouvées`;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="OPPORTUNITÉS"
        title="Trouvez le stage qui vous ressemble."
        subtitle="Explorez les offres disponibles et utilisez les filtres pour affiner votre recherche."
      />

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          updateFilters({ q: qInput });
        }}
        className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-xs sm:flex-row sm:items-center"
      >
        <label htmlFor="offers-search" className="sr-only">
          Rechercher un poste, une entreprise ou une compétence
        </label>
        <div className="relative flex flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-4 h-4 w-4 text-muted"
            aria-hidden="true"
          />
          <input
            id="offers-search"
            type="search"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="Poste, entreprise, compétence..."
            className="h-12 w-full rounded-xl bg-transparent pr-3 pl-11 text-sm text-text placeholder:text-muted focus-visible:outline-none"
          />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <aside className="w-full lg:sticky lg:top-24 lg:w-72 lg:shrink-0">
          <OfferFilters
            location={locationInput}
            type={type}
            skill={skillInput}
            hasActiveFilters={hasAnyFilter}
            activeFilterCount={activeFilterCount}
            onLocationChange={setLocationInput}
            onTypeChange={(nextType) => updateFilters({ type: nextType })}
            onSkillChange={setSkillInput}
            onReset={handleResetFilters}
          />
        </aside>

        <div ref={resultsTopRef} className="min-w-0 flex-1 space-y-5">
          <div className="space-y-1">
            <p aria-live="polite" className="text-sm font-semibold text-text">
              {loading && !data ? 'Recherche en cours…' : countLabel}
            </p>
            {!authLoading && !user && (
              <p className="text-xs text-muted">
                <Link
                  to="/login"
                  className="font-semibold text-accent-text hover:underline"
                >
                  Connectez-vous en tant qu&apos;étudiant
                </Link>{' '}
                pour voir votre compatibilité avec chaque offre.
              </p>
            )}
          </div>

          <ColdStartNotice visible={loading && slow} />

          {error && (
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

          {loading && !data && !error && (
            <div className="grid gap-5 md:grid-cols-2">
              <OfferCardSkeleton />
              <OfferCardSkeleton />
              <OfferCardSkeleton />
              <OfferCardSkeleton />
            </div>
          )}

          {!error && data && items.length === 0 && !loading && (
            <Card className="flex flex-col items-center gap-4 py-12 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky text-primary">
                <Search className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-text">
                Aucune offre ne correspond à votre recherche.
              </p>
              <Button variant="secondary" onClick={handleResetFilters}>
                Réinitialiser les filtres
              </Button>
            </Card>
          )}

          {!error && data && items.length > 0 && (
            <div
              className={`space-y-6 transition-opacity ${
                loading ? 'pointer-events-none opacity-60' : 'opacity-100'
              }`}
            >
              <div className="grid gap-5 md:grid-cols-2">
                {items.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} />
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}

          {(!user || user.role === 'COMPANY') && (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-sky p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-heading text-base font-semibold text-text">
                  Vous recrutez des stagiaires ?
                </p>
                <p className="mt-1 text-sm text-muted">
                  Diffusez vos offres de stage et PFE auprès des étudiants.
                </p>
              </div>
              <Button
                to={user ? '/company/publish' : '/register?role=company'}
                arrow
              >
                Publier une offre
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
