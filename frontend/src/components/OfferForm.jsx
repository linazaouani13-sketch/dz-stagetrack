import { useRef, useState } from 'react';
import {
  formToPayload,
  offerToForm,
  toLocalDateString,
  validateOfferForm,
} from '../utils/companyOffers';
import Alert from './Alert';
import Button from './Button';
import Input from './Input';
import Select from './Select';
import SkillInput from './SkillInput';
import Textarea from './Textarea';
import UniversityPicker from './UniversityPicker';

const FIELD_ORDER = [
  'title',
  'description',
  'location',
  'duration_months',
  'type',
  'deadline',
  'skills',
];

// Shared creation and edition form for company internship/PFE offers.
export default function OfferForm({
  initialValues,
  universities = [],
  submitLabel = "Publier l'offre",
  onSubmit,
  submitting = false,
  serverError = null,
}) {
  const formRef = useRef(null);
  const [values, setValues] = useState(() =>
    initialValues
      ? { ...offerToForm(null), ...initialValues }
      : offerToForm(null),
  );
  const [fieldErrors, setFieldErrors] = useState({});

  const todayStr = toLocalDateString();

  function handleChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateOfferForm(values);
    setFieldErrors(errors);

    const firstInvalid = FIELD_ORDER.find((key) => errors[key]);
    if (firstInvalid) {
      const target = formRef.current?.querySelector(`[name="${firstInvalid}"]`);
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
      return;
    }

    onSubmit(formToPayload(values));
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
    >
      <Input
        label="Titre"
        name="title"
        value={values.title}
        onChange={(e) => handleChange('title', e.target.value)}
        error={fieldErrors.title}
        maxLength={150}
        disabled={submitting}
        placeholder="ex. Stagiaire Développeur Full-Stack React / FastAPI"
        required
      />

      <Textarea
        label="Description"
        name="description"
        value={values.description}
        onChange={(e) => handleChange('description', e.target.value)}
        error={fieldErrors.description}
        maxLength={5000}
        rows={6}
        disabled={submitting}
        placeholder="Décrivez les missions, l'équipe et le contexte du stage..."
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Localisation (facultatif)"
          name="location"
          value={values.location}
          onChange={(e) => handleChange('location', e.target.value)}
          error={fieldErrors.location}
          maxLength={100}
          disabled={submitting}
          placeholder="ex. Alger, Oran, Constantine..."
        />

        <Input
          label="Durée en mois"
          name="duration_months"
          type="number"
          min={1}
          max={12}
          step={1}
          value={values.duration_months}
          onChange={(e) => handleChange('duration_months', e.target.value)}
          error={fieldErrors.duration_months}
          disabled={submitting}
          placeholder="ex. 6"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Type"
          name="type"
          value={values.type}
          onChange={(e) => handleChange('type', e.target.value)}
          error={fieldErrors.type}
          disabled={submitting}
        >
          <option value="STAGE">Stage</option>
          <option value="PFE">PFE</option>
        </Select>

        <Input
          label="Date limite (facultatif)"
          name="deadline"
          type="date"
          min={todayStr}
          value={values.deadline}
          onChange={(e) => handleChange('deadline', e.target.value)}
          error={fieldErrors.deadline}
          disabled={submitting}
        />
      </div>

      <SkillInput
        skills={values.skills}
        onChange={(nextSkills) => handleChange('skills', nextSkills)}
        max={15}
        error={fieldErrors.skills}
        disabled={submitting}
      />

      <UniversityPicker
        universities={universities}
        selectedIds={values.university_ids}
        onChange={(nextIds) => handleChange('university_ids', nextIds)}
        disabled={submitting}
      />

      {serverError && (
        <Alert variant="error" className="space-y-2">
          {serverError}
        </Alert>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
