import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiGet } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import Button from '../Button';
import Logo from '../Logo';

// Public layout with sticky navigation bar, responsive mobile menu, and navy footer with API status.
export default function PublicLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    data: healthData,
    error: healthError,
    loading: healthLoading,
  } = useApi((signal) => apiGet('/health', { auth: false, signal }), []);

  const isApiOnline = !healthLoading && !healthError && Boolean(healthData);
  const dashboardPath = user?.role === 'COMPANY' ? '/company' : '/offers';

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <nav
          aria-label="Navigation principale"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6"
        >
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <Logo />
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label="Basculer le menu de navigation"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-text hover:bg-bg md:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <div
            className={`${
              menuOpen ? 'flex' : 'hidden'
            } w-full flex-col gap-3 border-t border-border pt-3 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:justify-between md:border-t-0 md:pt-0 md:pl-8`}
          >
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
              <Link
                to="/offers"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-text hover:text-accent-text"
              >
                Opportunités
              </Link>
              <a
                href="/#comment-ca-marche"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-text hover:text-accent-text"
              >
                Comment ça marche
              </a>
              <a
                href="/#entreprises"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-text hover:text-accent-text"
              >
                Pour les entreprises
              </a>
            </div>

            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
              {user ? (
                <>
                  <Button to={dashboardPath} onClick={() => setMenuOpen(false)}>
                    Mon espace
                  </Button>
                  <Button variant="secondary" onClick={handleLogout}>
                    Déconnexion
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="px-3 py-2 text-sm font-semibold text-text hover:text-accent-text"
                  >
                    Se connecter
                  </Link>
                  <Button to="/register" onClick={() => setMenuOpen(false)}>
                    Créer un compte
                  </Button>
                </>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-primary text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <Logo variant="light" />
              <p className="mt-3 max-w-sm text-sm text-white/75">
                La plateforme qui facilite la rencontre entre les étudiants
                algériens et les entreprises qui recrutent en stage et PFE.
              </p>
            </div>

            <div>
              <h2 className="font-heading text-sm font-semibold text-white">
                Étudiants
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-white/75">
                <li>
                  <Link to="/offers" className="hover:text-white">
                    Trouver un stage
                  </Link>
                </li>
                <li>
                  <Link to="/applications" className="hover:text-white">
                    Mes candidatures
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-heading text-sm font-semibold text-white">
                Entreprises
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-white/75">
                <li>
                  <Link to="/company/publish" className="hover:text-white">
                    Publier une offre
                  </Link>
                </li>
                <li>
                  <Link to="/company" className="hover:text-white">
                    Espace entreprise
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/75 sm:flex-row sm:items-center">
            <p>Projet universitaire de Génie Logiciel 2025/2026</p>
            <p>
              API :{' '}
              {healthLoading ? (
                <span>vérification…</span>
              ) : isApiOnline ? (
                <span className="font-semibold text-accent-soft">en ligne</span>
              ) : (
                <span className="font-semibold text-error-soft">
                  hors ligne
                </span>
              )}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
