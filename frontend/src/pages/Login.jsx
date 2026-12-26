import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    if (!password) {
      errors.password = 'Veuillez saisir votre mot de passe.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    clearSessionExpired();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else {
        navigate(user.role === 'COMPANY' ? '/company' : '/offers', {
          replace: true,
        });
      }
    } catch (err) {
      setServerError(err.message || 'Échec de la connexion.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <PageHeader
        title="Se connecter"
        subtitle="Accédez à votre espace DZ-StageTrack."
      />

      <div className="space-y-4">
        {sessionExpired && (
          <Alert variant="error">
            Votre session a expiré, reconnectez-vous.
          </Alert>
        )}

        {serverError && <Alert variant="error">{serverError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            placeholder="exemple@demo.dz"
            required
          />

          <Input
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            required
          />

          <Button type="submit" loading={submitting} className="w-full">
            Se connecter
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Pas encore de compte ?{' '}
          <Link
            to="/register"
            className="font-medium text-primary hover:underline"
          >
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
