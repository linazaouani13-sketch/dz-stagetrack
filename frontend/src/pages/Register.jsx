import { useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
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

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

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
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else {
        navigate(user.role === 'COMPANY' ? '/company' : '/offers', {
          replace: true,
        });
      }
    } catch (err) {
      setServerError(err.message || "Échec de l'inscription.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <PageHeader
        title="Créer un compte"
        subtitle="Rejoignez DZ-StageTrack en tant qu'étudiant ou entreprise."
      />

      <div className="space-y-4">
        {serverError && <Alert variant="error">{serverError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-text">Vous êtes</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-text has-[:checked]:border-primary has-[:checked]:bg-bg">
                <input
                  type="radio"
                  name="role"
                  value="STUDENT"
                  checked={role === 'STUDENT'}
                  onChange={() => setRole('STUDENT')}
                  className="accent-primary"
                />
                Étudiant
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-text has-[:checked]:border-primary has-[:checked]:bg-bg">
                <input
                  type="radio"
                  name="role"
                  value="COMPANY"
                  checked={role === 'COMPANY'}
                  onChange={() => setRole('COMPANY')}
                  className="accent-primary"
                />
                Entreprise
              </label>
            </div>
          </fieldset>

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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            placeholder="8 caractères minimum"
            required
          />

          <Button type="submit" loading={submitting} className="w-full">
            Créer mon compte
          </Button>
        </form>

        <p className="text-center text-sm text-muted">
          Vous avez déjà un compte ?{' '}
          <Link
            to="/login"
            className="font-medium text-primary hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
