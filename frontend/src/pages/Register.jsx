import { Building2, GraduationCap, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import GoogleSignInButton from '../components/GoogleSignInButton';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getInitialRole(searchParams) {
  const param = searchParams.get('role')?.toLowerCase();
  if (param === 'company') {
    return 'COMPANY';
  }
  return 'STUDENT';
}

// Registration page with accessible role selector cards, password byte-length check, and auto-login.
export default function Register() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(() => getInitialRole(searchParams));
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search || ''}`
    : null;

  function validate() {
    const errors = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Veuillez saisir une adresse e-mail valide.';
    }

    const byteLength = new TextEncoder().encode(password).length;
    if (password.length < 8) {
      errors.password = 'Le mot de passe doit contenir au moins 8 caractères.';
    } else if (byteLength > 72) {
      errors.password =
        'Le mot de passe ne doit pas dépasser 72 octets en UTF-8.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function redirectAfterAuth(user) {
    if (redirectTarget) {
      navigate(redirectTarget, { replace: true });
    } else {
      navigate(user.role === 'COMPANY' ? '/company' : '/dashboard', {
        replace: true,
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        email: email.trim(),
        password,
        role,
      });
      redirectAfterAuth(user);
    } catch (err) {
      setServerError(err.message || "Échec de l'inscription.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleCredential(credential, selectedRole) {
    setServerError('');
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential, selectedRole || role);
      redirectAfterAuth(user);
    } catch (err) {
      setServerError(err.message || "Échec de l'inscription avec Google.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="BIENVENUE PARMI NOUS"
        title="Créez votre compte"
        subtitle="Choisissez votre profil pour commencer sur DZ-StageTrack."
      />

      {serverError && <Alert variant="error">{serverError}</Alert>}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-text">
            Type de compte
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border p-4 text-center text-sm font-semibold transition ${
                role === 'STUDENT'
                  ? 'border-accent bg-accent-soft text-text'
                  : 'border-border bg-surface text-muted hover:text-text'
              }`}
            >
              <input
                type="radio"
                name="role"
                value="STUDENT"
                checked={role === 'STUDENT'}
                onChange={() => setRole('STUDENT')}
                className="sr-only"
              />
              <GraduationCap
                className={`h-6 w-6 ${
                  role === 'STUDENT' ? 'text-accent-text' : 'text-muted'
                }`}
                aria-hidden="true"
              />
              <span>Étudiant</span>
            </label>

            <label
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border p-4 text-center text-sm font-semibold transition ${
                role === 'COMPANY'
                  ? 'border-accent bg-accent-soft text-text'
                  : 'border-border bg-surface text-muted hover:text-text'
              }`}
            >
              <input
                type="radio"
                name="role"
                value="COMPANY"
                checked={role === 'COMPANY'}
                onChange={() => setRole('COMPANY')}
                className="sr-only"
              />
              <Building2
                className={`h-6 w-6 ${
                  role === 'COMPANY' ? 'text-accent-text' : 'text-muted'
                }`}
                aria-hidden="true"
              />
              <span>Entreprise</span>
            </label>
          </div>
        </fieldset>

        <Input
          label="Adresse e-mail"
          type="email"
          icon={Mail}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          placeholder="prenom.nom@universite.dz"
          required
        />

        <Input
          label="Mot de passe"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          helperText="8 caractères minimum"
          required
        />

        <Button type="submit" arrow loading={submitting} className="w-full">
          Créer mon compte
        </Button>
      </form>

      {hasGoogleClientId && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span className="text-xs font-medium text-muted uppercase">ou</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
          <GoogleSignInButton
            role={role}
            onCredential={handleGoogleCredential}
          />
        </div>
      )}

      <p className="text-center text-sm text-muted">
        Déjà inscrit ?{' '}
        <Link
          to="/login"
          className="font-bold text-accent-text hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </div>
  );
}
