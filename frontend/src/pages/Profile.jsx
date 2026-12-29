import {
  Briefcase,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchSkillSuggestions,
  fetchSpecialties,
  fetchUniversities,
} from '../api/reference';
import {
  createCvEntry,
  deleteCvEntry,
  fetchMyCv,
  fetchMyGithub,
  fetchMyProfile,
  fetchMySkills,
  refreshMyGithub,
  saveMyProfile,
  saveMySkills,
  updateCvEntry,
} from '../api/students';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import ColdStartNotice from '../components/ColdStartNotice';
import Dialog from '../components/Dialog';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import SkillChip from '../components/SkillChip';
import Spinner from '../components/Spinner';
import Textarea from '../components/Textarea';
import { useApi } from '../hooks/useApi';
import { formatRelativeDate } from '../utils/format';
import {
  CV_TYPE_LABELS,
  normalizeSkill,
  validateCvEntry,
  validateProfileForm,
} from '../utils/profile';

const MAX_SKILLS = 30;
const MAX_SKILL_LENGTH = 40;

const CV_TYPE_ICONS = {
  EDUCATION: GraduationCap,
  EXPERIENCE: Briefcase,
  PROJECT: FolderGit2,
};

function cleanGithubInput(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
}

function formatCvMonth(isoDate) {
  if (!isoDate) {
    return '';
  }
  const [year, month] = String(isoDate).split('-').map(Number);
  if (!year || !month) {
    return isoDate;
  }
  const date = new Date(year, month - 1, 1);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatCvDateRange(startDate, endDate) {
  const start = formatCvMonth(startDate);
  if (!start) {
    return '';
  }
  const end = endDate ? formatCvMonth(endDate) : 'en cours';
  return `${start} – ${end}`;
}

function formatGithubDateTime(isoDate) {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getGithubRefreshErrorMessage(error) {
  if (error?.status === 404) {
    return "Ce nom d'utilisateur GitHub est introuvable.";
  }
  if (error?.status === 503) {
    return 'GitHub est momentanément indisponible. Réessayez plus tard.';
  }
  if (error?.status === 409) {
    return "Ajoutez et enregistrez votre nom d'utilisateur GitHub d'abord.";
  }
  return (
    error?.message ||
    'Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.'
  );
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6 animate-pulse lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="h-96 rounded-2xl border border-border bg-surface p-6" />
        <div className="h-48 rounded-2xl border border-border bg-surface p-6" />
        <div className="h-56 rounded-2xl border border-border bg-surface p-6" />
      </div>
      <div className="lg:col-span-1">
        <div className="h-72 rounded-2xl border border-border bg-surface p-6" />
      </div>
    </div>
  );
}

function LockedCard({ title }) {
  return (
    <Card className="bg-bg/60">
      <div className="flex items-center gap-2 text-muted">
        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <h2 className="font-heading text-lg font-bold text-muted">{title}</h2>
      </div>
      <p className="mt-2 text-sm text-muted">
        Enregistrez d&apos;abord votre profil.
      </p>
    </Card>
  );
}

function IdentityCard({
  profile,
  universities,
  specialties,
  refError,
  onSaved,
  onGithubDraftChange,
}) {
  const isCreation = !profile;
  const [form, setForm] = useState({
    first_name: profile?.first_name || '',
    last_name: profile?.last_name || '',
    university_id: profile?.university_id ? String(profile.university_id) : '',
    specialty_id: profile?.specialty_id ? String(profile.specialty_id) : '',
    github_username: profile?.github_username || '',
    bio: profile?.bio || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'github_username') {
      onGithubDraftChange(value);
    }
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
    setServerError(null);
    setFeedback(null);

    const errors = validateProfileForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const wasCreation = isCreation;
      const cleanedGithub = cleanGithubInput(form.github_username);
      const trimmedBio = form.bio.trim();

      const saved = await saveMyProfile({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        university_id: Number(form.university_id),
        specialty_id: Number(form.specialty_id),
        github_username: cleanedGithub || null,
        bio: trimmedBio || null,
      });

      setForm({
        first_name: saved.first_name || '',
        last_name: saved.last_name || '',
        university_id: saved.university_id ? String(saved.university_id) : '',
        specialty_id: saved.specialty_id ? String(saved.specialty_id) : '',
        github_username: saved.github_username || '',
        bio: saved.bio || '',
      });
      onGithubDraftChange(saved.github_username || '');
      onSaved(saved);
      setFeedback(wasCreation ? 'created' : 'updated');
    } catch (error) {
      setServerError(error?.message || "Impossible d'enregistrer le profil.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <h2 className="font-heading text-lg font-bold text-text">
        Informations personnelles
      </h2>

      {refError && (
        <Alert variant="error" className="mt-4">
          Impossible de charger les universités ou spécialités.
        </Alert>
      )}

      <div aria-live="polite" className="mt-4 space-y-3">
        {serverError && <Alert variant="error">{serverError}</Alert>}
        {feedback === 'created' && (
          <Alert
            variant="success"
            className="flex flex-wrap items-center gap-2"
          >
            <span>Profil créé. Vous pouvez maintenant postuler.</span>
            <Link to="/offers" className="font-semibold underline">
              Voir les offres
            </Link>
          </Alert>
        )}
        {feedback === 'updated' && (
          <Alert variant="success">Profil mis à jour.</Alert>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Prénom"
            name="first_name"
            value={form.first_name}
            onChange={(e) => handleChange('first_name', e.target.value)}
            error={fieldErrors.first_name}
            maxLength={100}
            required
          />
          <Input
            label="Nom"
            name="last_name"
            value={form.last_name}
            onChange={(e) => handleChange('last_name', e.target.value)}
            error={fieldErrors.last_name}
            maxLength={100}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Université"
            name="university_id"
            value={form.university_id}
            onChange={(e) => handleChange('university_id', e.target.value)}
            error={fieldErrors.university_id}
            required
          >
            <option value="">Sélectionner une université</option>
            {universities.map((univ) => (
              <option key={univ.id} value={String(univ.id)}>
                {univ.name}
              </option>
            ))}
          </Select>

          <Select
            label="Spécialité"
            name="specialty_id"
            value={form.specialty_id}
            onChange={(e) => handleChange('specialty_id', e.target.value)}
            error={fieldErrors.specialty_id}
            required
          >
            <option value="">Sélectionner une spécialité</option>
            {specialties.map((spec) => (
              <option key={spec.id} value={String(spec.id)}>
                {spec.name}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Nom d'utilisateur GitHub (facultatif)"
          name="github_username"
          value={form.github_username}
          onChange={(e) => handleChange('github_username', e.target.value)}
          error={fieldErrors.github_username}
          helperText="Sans le @. Il sert à afficher vos projets publics."
          placeholder="ex. octocat"
        />

        <Textarea
          label="Bio"
          name="bio"
          value={form.bio}
          onChange={(e) => handleChange('bio', e.target.value)}
          error={fieldErrors.bio}
          maxLength={1000}
          rows={4}
          placeholder="Présentez votre parcours, vos objectifs et vos centres d'intérêt..."
        />

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={saving}>
            Enregistrer le profil
          </Button>
        </div>
      </form>
    </Card>
  );
}

function SkillsCard() {
  const datalistId = useId();
  const { data, error, loading, reload } = useApi(
    (signal) => fetchMySkills(signal),
    [],
  );

  const [savedOverride, setSavedOverride] = useState(null);
  const [draftSkills, setDraftSkills] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const savedSkills = useMemo(() => {
    const source = savedOverride ?? data;
    return Array.isArray(source) ? source.map((s) => s.name) : [];
  }, [savedOverride, data]);

  const skills = draftSkills ?? savedSkills;

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await fetchSkillSuggestions(trimmed, controller.signal);
        setSuggestions(result.map((item) => item.name));
      } catch {
        // Ignore suggestion lookup failures (e.g. abort or network hiccup).
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputValue]);

  const visibleSuggestions = inputValue.trim() ? suggestions : [];

  const isDirty = useMemo(() => {
    if (skills.length !== savedSkills.length) {
      return true;
    }
    return skills.some((skill, idx) => skill !== savedSkills[idx]);
  }, [skills, savedSkills]);

  function handleAddSkill(event) {
    event.preventDefault();
    setInputError(null);
    setSaveSuccess(false);

    const normalized = normalizeSkill(inputValue);
    if (!normalized) {
      setInputError('Veuillez saisir une compétence.');
      return;
    }
    if (normalized.length > MAX_SKILL_LENGTH) {
      setInputError(
        `Une compétence ne doit pas dépasser ${MAX_SKILL_LENGTH} caractères.`,
      );
      return;
    }
    if (skills.includes(normalized)) {
      setInputError('Cette compétence est déjà dans votre liste.');
      return;
    }
    if (skills.length >= MAX_SKILLS) {
      setInputError(
        `Vous pouvez ajouter au maximum ${MAX_SKILLS} compétences.`,
      );
      return;
    }

    setDraftSkills([...skills, normalized]);
    setInputValue('');
  }

  function handleRemoveSkill(skillToRemove) {
    setSaveSuccess(false);
    setInputError(null);
    setDraftSkills(skills.filter((item) => item !== skillToRemove));
  }

  async function handleSaveSkills() {
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);
    try {
      const updated = await saveMySkills(skills);
      setSavedOverride(Array.isArray(updated) ? updated : []);
      setDraftSkills(null);
      setSaveSuccess(true);
    } catch (err) {
      setSaveError(err?.message || "Impossible d'enregistrer les compétences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-text">
          Compétences
        </h2>
        <span className="text-xs font-medium text-muted">
          {skills.length} / {MAX_SKILLS}
        </span>
      </div>

      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Spinner size="sm" />
          <span>Chargement des compétences...</span>
        </div>
      )}

      {!loading && error && (
        <Alert
          variant="error"
          className="mt-4 flex items-center justify-between gap-3"
        >
          <span>{error.message}</span>
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        </Alert>
      )}

      {!loading && !error && (
        <div className="mt-4 space-y-4">
          <div aria-live="polite" className="space-y-2">
            {saveError && <Alert variant="error">{saveError}</Alert>}
            {saveSuccess && (
              <Alert variant="success">Compétences enregistrées.</Alert>
            )}
          </div>

          <form
            onSubmit={handleAddSkill}
            className="flex flex-col gap-2 sm:flex-row sm:items-start"
          >
            <div className="flex-1">
              <Input
                label="Ajouter une compétence"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (inputError) {
                    setInputError(null);
                  }
                }}
                error={inputError}
                list={datalistId}
                placeholder="ex. React, Python, SQL..."
                maxLength={MAX_SKILL_LENGTH}
              />
              <datalist id={datalistId}>
                {visibleSuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <Button
              type="submit"
              variant="secondary"
              className="sm:mt-6.5"
              disabled={skills.length >= MAX_SKILLS}
            >
              Ajouter
            </Button>
          </form>

          {skills.length === 0 ? (
            <p className="text-sm text-muted">
              Ajoutez vos compétences pour obtenir un score de compatibilité.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <SkillChip key={skill}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Retirer ${skill}`}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted transition hover:bg-bg hover:text-text"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                </SkillChip>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-muted">
              {isDirty ? 'Modifications non enregistrées' : ''}
            </span>
            <Button
              onClick={handleSaveSkills}
              disabled={!isDirty}
              loading={saving}
            >
              Enregistrer mes compétences
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

const EMPTY_CV_FORM = {
  type: 'EDUCATION',
  title: '',
  organization: '',
  start_date: '',
  end_date: '',
  description: '',
};

function CvCard() {
  const { data, error, loading, reload } = useApi(
    (signal) => fetchMyCv(signal),
    [],
  );

  const entries = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [form, setForm] = useState(EMPTY_CV_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  function openCreateDialog() {
    setEditingEntry(null);
    setForm(EMPTY_CV_FORM);
    setFieldErrors({});
    setDialogError(null);
    setFormOpen(true);
  }

  function openEditDialog(entry) {
    setEditingEntry(entry);
    setForm({
      type: entry.type || 'EDUCATION',
      title: entry.title || '',
      organization: entry.organization || '',
      start_date: entry.start_date || '',
      end_date: entry.end_date || '',
      description: entry.description || '',
    });
    setFieldErrors({});
    setDialogError(null);
    setFormOpen(true);
  }

  function closeFormDialog() {
    if (submitting) {
      return;
    }
    setFormOpen(false);
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    setDialogError(null);

    const errors = validateCvEntry(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: form.type,
        title: form.title.trim(),
        organization: form.organization.trim() || null,
        start_date: form.start_date,
        end_date: form.end_date || null,
        description: form.description.trim() || null,
      };

      if (editingEntry) {
        await updateCvEntry(editingEntry.id, payload);
      } else {
        await createCvEntry(payload);
      }

      setFormOpen(false);
      reload();
    } catch (err) {
      setDialogError(err?.message || "Impossible d'enregistrer cette entrée.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteCvEntry(deleteTarget.id);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(err?.message || 'Impossible de supprimer cette entrée.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-text">Parcours</h2>
        <Button variant="secondary" onClick={openCreateDialog}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ajouter une entrée</span>
        </Button>
      </div>

      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Spinner size="sm" />
          <span>Chargement du parcours...</span>
        </div>
      )}

      {!loading && error && (
        <Alert
          variant="error"
          className="mt-4 flex items-center justify-between gap-3"
        >
          <span>{error.message}</span>
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        </Alert>
      )}

      {!loading && !error && entries.length === 0 && (
        <p className="mt-4 text-sm text-muted">
          Aucune entrée pour l&apos;instant. Ajoutez votre formation, vos
          expériences et vos projets.
        </p>
      )}

      {!loading && !error && entries.length > 0 && (
        <ul className="mt-4 divide-y divide-border">
          {entries.map((entry) => {
            const TypeIcon = CV_TYPE_ICONS[entry.type] || GraduationCap;
            const dateRange = formatCvDateRange(
              entry.start_date,
              entry.end_date,
            );

            return (
              <li key={entry.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>
                        <TypeIcon
                          className="mr-1.5 h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {CV_TYPE_LABELS[entry.type] || entry.type}
                      </Badge>
                      {dateRange && (
                        <span className="text-xs text-muted">{dateRange}</span>
                      )}
                    </div>
                    <h3 className="font-heading text-base font-bold text-text">
                      {entry.title}
                    </h3>
                    {entry.organization && (
                      <p className="text-sm font-medium text-muted">
                        {entry.organization}
                      </p>
                    )}
                    {entry.description && (
                      <p className="whitespace-pre-line text-sm text-text">
                        {entry.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditDialog(entry)}
                      aria-label={`Modifier ${entry.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-bg hover:text-text"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(entry);
                      }}
                      aria-label={`Supprimer ${entry.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-error-soft hover:text-error"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={formOpen}
        title={editingEntry ? "Modifier l'entrée" : 'Ajouter une entrée'}
        onClose={closeFormDialog}
        disableClose={submitting}
      >
        <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
          {dialogError && <Alert variant="error">{dialogError}</Alert>}

          <Select
            label="Type"
            name="type"
            value={form.type}
            onChange={(e) => handleFieldChange('type', e.target.value)}
            error={fieldErrors.type}
            disabled={submitting}
          >
            <option value="EDUCATION">Formation</option>
            <option value="EXPERIENCE">Expérience</option>
            <option value="PROJECT">Projet</option>
          </Select>

          <Input
            label="Titre"
            name="title"
            value={form.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            error={fieldErrors.title}
            maxLength={150}
            disabled={submitting}
            required
          />

          <Input
            label="Organisation (facultatif)"
            name="organization"
            value={form.organization}
            onChange={(e) => handleFieldChange('organization', e.target.value)}
            error={fieldErrors.organization}
            maxLength={200}
            disabled={submitting}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date de début"
              type="date"
              name="start_date"
              value={form.start_date}
              onChange={(e) => handleFieldChange('start_date', e.target.value)}
              error={fieldErrors.start_date}
              disabled={submitting}
              required
            />
            <Input
              label="Date de fin (facultatif)"
              type="date"
              name="end_date"
              value={form.end_date}
              onChange={(e) => handleFieldChange('end_date', e.target.value)}
              error={fieldErrors.end_date}
              disabled={submitting}
            />
          </div>

          <Textarea
            label="Description (facultatif)"
            name="description"
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            error={fieldErrors.description}
            maxLength={2000}
            rows={4}
            disabled={submitting}
          />

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={closeFormDialog}
            >
              Annuler
            </Button>
            <Button type="submit" loading={submitting}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        title="Supprimer cette entrée ?"
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
        disableClose={deleting}
      >
        <div className="space-y-4">
          {deleteError && <Alert variant="error">{deleteError}</Alert>}
          <p className="text-sm text-muted">
            Voulez-vous vraiment supprimer « {deleteTarget?.title} » de votre
            parcours ?
          </p>
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Annuler
            </Button>
            <Button
              variant="primary"
              loading={deleting}
              onClick={handleConfirmDelete}
              className="bg-error hover:bg-error/90"
            >
              Supprimer
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
}

function GithubCard({ savedUsername, draftUsername }) {
  const { data, error, loading, reload } = useApi(
    (signal) => (savedUsername ? fetchMyGithub(signal) : Promise.resolve(null)),
    [savedUsername],
  );

  const [freshData, setFreshData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(null);

  const githubData = freshData ?? data;

  const cleanedSaved = cleanGithubInput(savedUsername);
  const cleanedDraft = cleanGithubInput(draftUsername);
  const hasUnsavedUsername =
    Boolean(cleanedSaved) && cleanedDraft !== cleanedSaved;

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshError(null);
    try {
      const fresh = await refreshMyGithub();
      setFreshData(fresh);
    } catch (err) {
      setRefreshError(getGithubRefreshErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <Card>
      <h2 className="font-heading text-lg font-bold text-text">
        Projets GitHub
      </h2>

      {!cleanedSaved ? (
        <p className="mt-3 text-sm text-muted">
          Ajoutez votre nom d&apos;utilisateur GitHub dans vos informations
          personnelles pour afficher vos projets publics.
        </p>
      ) : (
        <div className="mt-3 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <a
              href={`https://github.com/${cleanedSaved}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline"
            >
              <span>@{cleanedSaved}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <Button
              variant="secondary"
              loading={refreshing}
              onClick={handleRefresh}
              className="min-h-10 px-3 py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Actualiser depuis GitHub</span>
            </Button>
          </div>

          {hasUnsavedUsername && (
            <p className="text-xs text-muted">
              Enregistrez votre profil pour utiliser le nouveau nom
              d&apos;utilisateur.
            </p>
          )}

          {refreshError && <Alert variant="error">{refreshError}</Alert>}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Spinner size="sm" />
              <span>Chargement des données GitHub...</span>
            </div>
          )}

          {!loading && error && (
            <Alert variant="error" className="space-y-2">
              <p>{error.message}</p>
              <Button variant="secondary" onClick={reload}>
                Réessayer
              </Button>
            </Alert>
          )}

          {!loading && !error && !githubData && (
            <p className="text-sm text-muted">
              Aucune donnée GitHub pour l&apos;instant.
            </p>
          )}

          {!loading && !error && githubData && (
            <div className="space-y-4">
              {githubData.stale && (
                <Alert variant="info">
                  Ces données proviennent du cache : GitHub est momentanément
                  indisponible.
                </Alert>
              )}

              {githubData.fetched_at && (
                <p className="text-xs text-muted">
                  Dernière mise à jour :{' '}
                  {formatGithubDateTime(githubData.fetched_at)}
                </p>
              )}

              {Array.isArray(githubData.top_languages) &&
                githubData.top_languages.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {githubData.top_languages.map((item) => (
                      <SkillChip key={item.language}>
                        {item.language} ({item.count})
                      </SkillChip>
                    ))}
                  </div>
                )}

              {Array.isArray(githubData.repos) &&
              githubData.repos.length > 0 ? (
                <ul className="divide-y divide-border">
                  {githubData.repos.map((repo, index) => {
                    const safeUrl =
                      typeof repo.url === 'string' &&
                      repo.url.startsWith('https://')
                        ? repo.url
                        : null;
                    const updatedLabel = formatRelativeDate(repo.updated_at);

                    return (
                      <li
                        key={repo.url || repo.name || index}
                        className="space-y-1 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-start justify-between gap-2">
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm font-semibold text-accent-text hover:underline"
                            >
                              <span>{repo.name || 'Dépôt sans nom'}</span>
                              <ExternalLink
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <span className="text-sm font-semibold text-text">
                              {repo.name || 'Dépôt sans nom'}
                            </span>
                          )}
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{repo.stars ?? 0}</span>
                          </span>
                        </div>

                        {repo.description && (
                          <p className="text-xs text-muted">
                            {repo.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                          {repo.language && <span>{repo.language}</span>}
                          {updatedLabel && <span>{updatedLabel}</span>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">Aucun dépôt public trouvé.</p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// Student profile management page supporting creation mode, identity, skills, CV entries, and cached GitHub projects.
export default function Profile() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Mon profil — DZ-StageTrack';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const profileApi = useApi((signal) => fetchMyProfile(signal), []);
  const universitiesApi = useApi((signal) => fetchUniversities(signal), []);
  const specialtiesApi = useApi((signal) => fetchSpecialties(signal), []);

  const [profileOverride, setProfileOverride] = useState(undefined);
  const [githubDraft, setGithubDraft] = useState('');

  const profile =
    profileOverride !== undefined ? profileOverride : profileApi.data;
  const hasProfile = Boolean(profile);

  const universities = useMemo(
    () => (Array.isArray(universitiesApi.data) ? universitiesApi.data : []),
    [universitiesApi.data],
  );
  const specialties = useMemo(
    () => (Array.isArray(specialtiesApi.data) ? specialtiesApi.data : []),
    [specialtiesApi.data],
  );

  const refError = universitiesApi.error || specialtiesApi.error;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="MON ESPACE"
        title="Mon profil"
        subtitle="Un profil complet améliore vos recommandations et vous permet de postuler."
      />

      <ColdStartNotice visible={profileApi.loading && profileApi.slow} />

      {profileApi.loading && <ProfileSkeleton />}

      {!profileApi.loading && profileApi.error && (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{profileApi.error.message}</span>
          <Button variant="secondary" onClick={profileApi.reload}>
            Réessayer
          </Button>
        </Alert>
      )}

      {!profileApi.loading && !profileApi.error && (
        <div className="space-y-6">
          {!hasProfile && (
            <Alert variant="info">
              Créez votre profil pour pouvoir postuler aux offres.
            </Alert>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <IdentityCard
                profile={profile}
                universities={universities}
                specialties={specialties}
                refError={refError}
                onSaved={(saved) => setProfileOverride(saved)}
                onGithubDraftChange={setGithubDraft}
              />

              {hasProfile ? (
                <>
                  <SkillsCard />
                  <CvCard />
                </>
              ) : (
                <>
                  <LockedCard title="Compétences" />
                  <LockedCard title="Parcours" />
                </>
              )}
            </div>

            <div className="lg:col-span-1">
              {hasProfile ? (
                <GithubCard
                  key={profile.github_username || 'none'}
                  savedUsername={profile.github_username}
                  draftUsername={githubDraft}
                />
              ) : (
                <LockedCard title="Projets GitHub" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
