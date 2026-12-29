import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchMyCompanyProfile,
  saveMyCompanyProfile,
} from '../../api/companies';
import Alert from '../../components/Alert';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ColdStartNotice from '../../components/ColdStartNotice';
import Input from '../../components/Input';
import PageHeader from '../../components/PageHeader';
import Textarea from '../../components/Textarea';
import { useApi } from '../../hooks/useApi';
import { validateCompanyProfile } from '../../utils/companyOffers';

function CompanyProfileForm({ initialProfile, onSaved }) {
  const isCreation = !initialProfile;
  const [form, setForm] = useState({
    name: initialProfile?.name || '',
    description: initialProfile?.description || '',
    website: initialProfile?.website || '',
    city: initialProfile?.city || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) {
      return;
    }
    setServerError(null);

    const errors = validateCompanyProfile(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const saved = await saveMyCompanyProfile({
        name: form.name.trim(),
        description: form.description.trim() || null,
        website: form.website.trim() || null,
        city: form.city.trim() || null,
      });
      onSaved(saved, isCreation);
    } catch (error) {
      setServerError(
        error?.message || "Impossible d'enregistrer le profil de l'entreprise.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <Input
        label="Nom de l'entreprise"
        name="name"
        value={form.name}
        onChange={(e) => handleChange('name', e.target.value)}
        error={fieldErrors.name}
        maxLength={150}
        disabled={saving}
        placeholder="ex. TechDZ Solutions"
        required
      />

      <Textarea
        label="Description"
        name="description"
        value={form.description}
        onChange={(e) => handleChange('description', e.target.value)}
        error={fieldErrors.description}
        maxLength={2000}
        rows={5}
        disabled={saving}
        placeholder="Présentez votre activité, votre équipe et vos projets..."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Site web (facultatif)"
          name="website"
          type="url"
          value={form.website}
          onChange={(e) => handleChange('website', e.target.value)}
          error={fieldErrors.website}
          maxLength={255}
          disabled={saving}
          placeholder="https://exemple.dz"
        />

        <Input
          label="Ville (facultatif)"
          name="city"
          value={form.city}
          onChange={(e) => handleChange('city', e.target.value)}
          error={fieldErrors.city}
          maxLength={100}
          disabled={saving}
          placeholder="ex. Alger"
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={saving}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

// Company profile creation and edition page.
export default function CompanyProfile() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Profil de l'entreprise — DZ-StageTrack";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const { data, error, loading, slow, reload } = useApi(
    (signal) => fetchMyCompanyProfile(signal),
    [],
  );

  const [profileOverride, setProfileOverride] = useState(undefined);
  const [feedback, setFeedback] = useState(null);

  const profile = profileOverride !== undefined ? profileOverride : data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title="Profil de l'entreprise"
        subtitle="Ces informations sont affichées sur vos offres."
      />

      <ColdStartNotice visible={loading && slow} />

      {loading && (
        <div
          aria-hidden="true"
          className="h-96 animate-pulse rounded-2xl border border-border bg-surface p-6"
        />
      )}

      {!loading && error && (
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

      {!loading && !error && (
        <div className="max-w-3xl space-y-4">
          {!profile && (
            <Alert variant="info">
              Créez le profil de votre entreprise pour pouvoir publier des
              offres.
            </Alert>
          )}

          <div aria-live="polite">
            {feedback === 'created' && (
              <Alert
                variant="success"
                className="flex flex-wrap items-center gap-2"
              >
                <span>Profil créé.</span>
                <Link to="/company/publish" className="font-semibold underline">
                  Publier ma première offre
                </Link>
              </Alert>
            )}
            {feedback === 'updated' && (
              <Alert variant="success">Profil mis à jour.</Alert>
            )}
          </div>

          <Card>
            <CompanyProfileForm
              key={profile ? String(profile.id) : 'new'}
              initialProfile={profile}
              onSaved={(saved, wasCreation) => {
                setProfileOverride(saved);
                setFeedback(wasCreation ? 'created' : 'updated');
              }}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
