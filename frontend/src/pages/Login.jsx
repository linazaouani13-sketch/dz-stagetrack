import { Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import GoogleSignInButton from '../components/GoogleSignInButton';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Login page with email/password validation, session-expired banner, and role-based redirect.
export default function Login() {
  const { login, loginWithGoogle, sessionExpired, clearSessionExpired } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search || ''}`
    : null;

  function redirectAfterAuth(user) {
    if (redirectTarget) {
      navigate(redirectTarget, { replace: true });
    } else {
      navigate(user.role === 'COMPANY' ? '/company' : '/dashboard', {
        replace: true,
      });
    }
  }

  function validate() {
    const errors = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Veuillez saisir une adresse e-mail valide.';
    }
    if (!password) {
      errors.password = 'Veuillez saisir votre mot de passe.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError(null);
    clearSessionExpired();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      redirectAfterAuth(user);
    } catch (err) {
      setServerError({
        message: err.message || 'Échec de la connexion.',
        showRegisterLink: false,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleCredential(credential) {
    setServerError(null);
    clearSessionExpired();
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential);
      redirectAfterAuth(user);
    } catch (err) {
      setServerError({
        message: err.message || 'Échec de la connexion Google.',
        showRegisterLink: err?.status === 404,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="HEUREUX DE VOUS REVOIR"
        title="Connectez-vous à votre espace"
        subtitle="Accédez à vos offres, candidatures et suivi en temps réel."
      />

      {sessionExpired && (
        <Alert variant="error">Votre session a expiré, reconnectez-vous.</Alert>
      )}

      {serverError && (
        <Alert variant="error" className="space-y-2">
          <p>{serverError.message}</p>
          {serverError.showRegisterLink && (
            <p>
              <Link to="/register" className="font-semibold underline">
                Créer un compte
              </Link>
            </p>
          )}
        </Alert>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          required
        />

        <Button type="submit" arrow loading={submitting} className="w-full">
          Se connecter
        </Button>
      </form>

      {hasGoogleClientId && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span className="text-xs font-medium text-muted uppercase">ou</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>
          <GoogleSignInButton onCredential={handleGoogleCredential} />
        </div>
      )}

      <p className="text-center text-sm text-muted">
        Pas encore de compte ?{' '}
        <Link
          to="/register"
          className="font-bold text-accent-text hover:underline"
        >
          Créer un compte
        </Link>
      </p>
    </div>
  );
}
