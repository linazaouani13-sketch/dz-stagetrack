import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/login');
  }

  const navLinkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-primary text-white'
        : 'text-text hover:bg-bg hover:text-primary'
    }`;

  let links = [
    { to: '/offers', label: 'Opportunités' },
    { to: '/login', label: 'Se connecter' },
    { to: '/register', label: 'Créer un compte' },
  ];

  if (user?.role === 'STUDENT') {
    links = [
      { to: '/offers', label: 'Opportunités' },
      { to: '/applications', label: 'Mes candidatures' },
      { to: '/profile', label: 'Mon profil' },
    ];
  } else if (user?.role === 'COMPANY') {
    links = [
      { to: '/company/offers', label: 'Mes offres' },
      { to: '/company/candidates', label: 'Candidatures' },
      { to: '/company/publish', label: 'Publier une offre' },
    ];
  }

  return (
    <header className="border-b border-border bg-surface">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3"
      >
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="text-lg font-bold tracking-tight text-primary"
        >
          DZ-StageTrack
        </Link>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label="Basculer le menu de navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center rounded-md border border-border px-3 py-1.5 text-sm font-medium text-text hover:bg-bg sm:hidden"
        >
          Menu
        </button>

        <div
          className={`${
            menuOpen ? 'flex' : 'hidden'
          } w-full flex-col gap-2 sm:flex sm:w-auto sm:flex-row sm:items-center sm:gap-3`}
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className={navLinkClass}
            >
              {link.label}
            </NavLink>
          ))}

          {user && (
            <div className="flex flex-col gap-2 border-t border-border pt-2 sm:flex-row sm:items-center sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
              <span className="text-sm text-muted">{user.email}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-border px-3 py-1.5 text-left text-sm font-medium text-text transition hover:bg-bg sm:text-center"
              >
                Déconnexion
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
