import { Building2, Clock, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet } from '../api/client';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import CompatBadge from '../components/CompatBadge';
import SkillChip from '../components/SkillChip';
import { useApi } from '../hooks/useApi';

const STEPS = [
  {
    number: '01',
    title: 'Créez votre profil',
    description:
      'Renseignez votre université, votre spécialité et vos compétences techniques en quelques minutes.',
  },
  {
    number: '02',
    title: 'Trouvez votre match',
    description:
      'Parcourez les offres de stage et PFE et repérez celles qui correspondent à votre profil.',
  },
  {
    number: '03',
    title: 'Suivez vos candidatures',
    description:
      'Consultez l’avancement de chaque candidature en temps réel, de la réception à la réponse finale.',
  },
];

// Public landing page with hero search, illustrative offer card, 3-step guide, and CTA.
export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const { loading, slow } = useApi(
    (signal) => apiGet('/health', { auth: false, signal }),
    [],
  );

  function handleSearch(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/offers?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/offers');
    }
  }

  return (
    <div>
      {loading && slow && (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <ColdStartNotice visible />
        </div>
      )}

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <span className="inline-flex rounded-full bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent-text">
              La plateforme des stages et PFE
            </span>

            <h1 className="font-heading text-3xl leading-tight font-bold text-text sm:text-5xl">
              Trouvez votre prochain stage ou PFE{' '}
              <span className="text-accent">en Algérie</span>
            </h1>

            <p className="max-w-xl text-base text-muted sm:text-lg">
              Créez votre profil, postulez en un clic et suivez chaque
              candidature.
            </p>

            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-xs sm:flex-row sm:items-center"
            >
              <label htmlFor="home-search" className="sr-only">
                Rechercher un poste, une entreprise ou une compétence
              </label>
              <div className="relative flex flex-1 items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="home-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Poste, entreprise ou compétence..."
                  className="h-12 w-full rounded-xl bg-transparent pr-3 pl-10 text-sm text-text placeholder:text-muted focus-visible:outline-none"
                />
              </div>
              <Button type="submit">Rechercher</Button>
            </form>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button to="/offers" arrow>
                Trouver un stage
              </Button>
              <Button to="/register?role=company" variant="secondary">
                Je suis une entreprise
              </Button>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="rounded-2xl bg-sky p-6">
              <p className="mb-3 text-xs font-semibold tracking-widest text-muted uppercase">
                Exemple
              </p>
              <Card className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar initials="SA" variant="sky" />
                    <div>
                      <h2 className="font-heading text-base font-bold text-text">
                        Développeur Front-end
                      </h2>
                      <p className="text-sm text-muted">Société A · Alger</p>
                    </div>
                  </div>
                  <CompatBadge score={75} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge>PFE · 6 mois</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    Alger
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />6 mois
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <SkillChip>React</SkillChip>
                  <SkillChip>Tailwind CSS</SkillChip>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section
        id="comment-ca-marche"
        className="border-t border-border bg-surface py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold tracking-widest text-accent-text uppercase">
            COMMENT ÇA MARCHE
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold text-text sm:text-3xl">
            Trois étapes simples pour décrocher votre stage
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <Card key={step.number} className="space-y-3">
                <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 font-heading text-xs font-bold text-accent-text">
                  {step.number}
                </span>
                <h3 className="font-heading text-lg font-semibold text-text">
                  {step.title}
                </h3>
                <p className="text-sm text-muted">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="entreprises" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Card className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-semibold tracking-widest text-accent-text uppercase">
                POUR LES ENTREPRISES
              </p>
              <h2 className="font-heading text-2xl font-bold text-text">
                Recrutez des étudiants motivés partout en Algérie
              </h2>
              <p className="text-sm text-muted">
                Publiez vos offres de stage ou de PFE, précisez les compétences
                attendues et suivez facilement les candidatures reçues.
              </p>
            </div>
            <Button to="/register?role=company" arrow>
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Publier votre première offre</span>
            </Button>
          </Card>
        </div>
      </section>

      <section className="bg-accent-soft py-14">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-left">
          <h2 className="font-heading text-2xl font-bold text-text sm:text-3xl">
            Votre prochaine expérience vous attend.
          </h2>
          <Button to="/register" arrow>
            Commencer maintenant
          </Button>
        </div>
      </section>
    </div>
  );
}
