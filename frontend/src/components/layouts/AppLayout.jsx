import {
  Briefcase,
  Building2,
  Compass,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  User,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../Avatar';
import Logo from '../Logo';

function getInitials(email) {
  if (!email) {
    return 'DZ';
  }
  const local = email.split('@')[0] || email;
  const parts = local.split(/[._-]/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

// Authenticated dashboard layout with responsive left sidebar, top user bar, and role-specific links.
export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isCompany = user?.role === 'COMPANY';
  const sectionLabel = isCompany ? 'ESPACE ENTREPRISE' : 'ESPACE ÉTUDIANT';
  const roleLabel = isCompany ? 'Entreprise' : 'Étudiant';

  const navItems = isCompany
    ? [
        {
          to: '/company',
          label: "Vue d'ensemble",
          icon: LayoutDashboard,
          end: true,
        },
        { to: '/company/offers', label: 'Mes offres', icon: Briefcase },
        { to: '/company/candidates', label: 'Candidatures', icon: Users },
        {
          to: '/company/publish',
          label: 'Publier une offre',
          icon: PlusCircle,
        },
        {
          to: '/company/profile',
          label: 'Profil entreprise',
          icon: Building2,
        },
      ]
    : [
        {
          to: '/dashboard',
          label: "Vue d'ensemble",
          icon: LayoutDashboard,
          end: true,
        },
        { to: '/offers', label: 'Trouver un stage', icon: Compass },
        { to: '/applications', label: 'Mes candidatures', icon: FileText },
        { to: '/profile', label: 'Mon profil', icon: User },
      ];

  function handleLogout() {
    logout();
    setSidebarOpen(false);
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-bg text-text">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-primary/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-border bg-surface p-5 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/" onClick={() => setSidebarOpen(false)}>
              <Logo />
            </Link>
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setSidebarOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-bg lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div>
            <p className="mb-2 px-3 text-xs font-semibold tracking-widest text-muted uppercase">
              {sectionLabel}
            </p>
            <nav aria-label="Navigation de l'espace" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={Boolean(item.end)}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-primary text-white'
                          : 'text-muted hover:bg-bg hover:text-text'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="rounded-2xl bg-primary p-4 text-white">
          {isCompany ? (
            <>
              <p className="font-heading text-sm font-semibold">
                Publiez une offre
              </p>
              <p className="mt-1 text-xs text-white/75">
                Trouvez vos prochains stagiaires et PFE en quelques minutes.
              </p>
              <Link
                to="/company/publish"
                onClick={() => setSidebarOpen(false)}
                className="mt-3 inline-block text-xs font-semibold text-accent-soft hover:underline"
              >
                Publier une offre →
              </Link>
            </>
          ) : (
            <>
              <p className="font-heading text-sm font-semibold">
                Prêt pour la suite ?
              </p>
              <p className="mt-1 text-xs text-white/75">
                Complétez votre profil pour pouvoir postuler.
              </p>
              <Link
                to="/profile"
                onClick={() => setSidebarOpen(false)}
                className="mt-3 inline-block text-xs font-semibold text-accent-soft hover:underline"
              >
                Compléter mon profil →
              </Link>
            </>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 sm:px-6">
          <button
            type="button"
            aria-expanded={sidebarOpen}
            aria-label="Ouvrir le menu"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border text-text hover:bg-bg lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <Avatar initials={getInitials(user?.email)} size="sm" />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-text">{user?.email}</p>
              <p className="text-xs text-muted">{roleLabel}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text transition hover:bg-bg"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Déconnexion</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
