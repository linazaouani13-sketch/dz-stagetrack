import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../Logo';

const BULLETS = [
  'Des offres adaptées à votre parcours',
  'Des candidatures suivies en temps réel',
  'Un suivi clair de chaque étape',
];

// Split-screen authentication layout with navy branding panel and centered form area.
export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-surface text-text">
      <aside className="hidden bg-primary p-12 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-between">
        <div>
          <Link to="/">
            <Logo variant="light" />
          </Link>
        </div>

        <div className="max-w-md space-y-6">
          <span className="inline-flex rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-accent-soft">
            Stages et PFE en Algérie
          </span>
          <h2 className="font-heading text-3xl leading-tight font-bold text-white">
            Votre prochaine opportunité commence par une rencontre.
          </h2>
          <p className="text-sm leading-relaxed text-white/80">
            Rejoignez une plateforme pensée pour simplifier la recherche de
            stages et le suivi des candidatures.
          </p>
          <ul className="space-y-3 pt-2">
            {BULLETS.map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm text-white/90"
              >
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/60">
          Projet universitaire de Génie Logiciel 2025/2026
        </p>
      </aside>

      <div className="flex flex-1 flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between lg:justify-end">
          <Link to="/" className="lg:hidden">
            <Logo />
          </Link>
          <Link
            to="/"
            className="text-sm font-medium text-muted hover:text-primary"
          >
            ← Retour à l&apos;accueil
          </Link>
        </div>

        <main className="mx-auto my-auto w-full max-w-[28rem] py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
