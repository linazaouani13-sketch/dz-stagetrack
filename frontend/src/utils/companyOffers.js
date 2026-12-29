export const OFFER_TYPE_LABELS = {
  STAGE: 'Stage',
  PFE: 'PFE',
};

export const OFFER_STATUS_LABELS = {
  OPEN: 'Ouverte',
  CLOSED: 'Fermée',
};

// Example: toLocalDateString(new Date(2026, 0, 5)) -> '2026-01-05'
export function toLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Example: validateCompanyProfile({ name: '', website: 'bad.dz' }) -> { name: '...', website: '...' }
export function validateCompanyProfile({
  name,
  description,
  website,
  city,
} = {}) {
  const errors = {};

  const trimmedName = String(name ?? '').trim();
  if (!trimmedName) {
    errors.name = "Le nom de l'entreprise est obligatoire.";
  } else if (trimmedName.length > 150) {
    errors.name = "Le nom de l'entreprise ne doit pas dépasser 150 caractères.";
  }

  if (description && String(description).length > 2000) {
    errors.description = 'La description ne doit pas dépasser 2000 caractères.';
  }

  const trimmedWebsite = String(website ?? '').trim();
  if (trimmedWebsite) {
    if (trimmedWebsite.length > 255) {
      errors.website = 'Le site web ne doit pas dépasser 255 caractères.';
    } else if (
      !trimmedWebsite.startsWith('http://') &&
      !trimmedWebsite.startsWith('https://')
    ) {
      errors.website = 'Le site web doit commencer par http:// ou https://.';
    }
  }

  const trimmedCity = String(city ?? '').trim();
  if (trimmedCity.length > 100) {
    errors.city = 'La ville ne doit pas dépasser 100 caractères.';
  }

  return errors;
}

// Example: validateOfferForm({ title: 'Ab', description: 'Court', duration_months: 0, type: 'STAGE' }) -> { title: '...', description: '...', duration_months: '...' }
export function validateOfferForm(
  {
    title,
    description,
    location,
    duration_months,
    type,
    deadline,
    skills,
  } = {},
  today = new Date(),
) {
  const errors = {};

  const trimmedTitle = String(title ?? '').trim();
  if (trimmedTitle.length < 3) {
    errors.title = 'Le titre doit contenir au moins 3 caractères.';
  } else if (trimmedTitle.length > 150) {
    errors.title = 'Le titre ne doit pas dépasser 150 caractères.';
  }

  const trimmedDesc = String(description ?? '').trim();
  if (trimmedDesc.length < 10) {
    errors.description = 'La description doit contenir au moins 10 caractères.';
  } else if (trimmedDesc.length > 5000) {
    errors.description = 'La description ne doit pas dépasser 5000 caractères.';
  }

  const trimmedLocation = String(location ?? '').trim();
  if (trimmedLocation.length > 100) {
    errors.location = 'La localisation ne doit pas dépasser 100 caractères.';
  }

  const rawDuration = String(duration_months ?? '').trim();
  const parsedDuration = Number(rawDuration);
  if (
    !rawDuration ||
    !Number.isInteger(parsedDuration) ||
    parsedDuration < 1 ||
    parsedDuration > 12
  ) {
    errors.duration_months =
      'La durée doit être un nombre entier entre 1 et 12 mois.';
  }

  if (type !== 'STAGE' && type !== 'PFE') {
    errors.type = 'Le type doit être Stage ou PFE.';
  }

  const trimmedDeadline = String(deadline ?? '').trim();
  if (trimmedDeadline) {
    const todayStr = toLocalDateString(today);
    if (trimmedDeadline < todayStr) {
      errors.deadline =
        "La date limite doit être aujourd'hui ou une date ultérieure.";
    }
  }

  if (Array.isArray(skills) && skills.length > 15) {
    errors.skills = 'Vous pouvez ajouter au maximum 15 compétences.';
  }

  return errors;
}

// Example: offerToForm({ title: 'Stage React', restricted_universities: [{ id: 2, name: 'ESI' }], skills: ['react'], deadline: '2026-06-01', ... }) -> { ..., university_ids: [2], skills: ['react'], deadline: '2026-06-01' }
export function offerToForm(offer) {
  if (!offer) {
    return {
      title: '',
      description: '',
      location: '',
      duration_months: '',
      type: 'STAGE',
      deadline: '',
      skills: [],
      university_ids: [],
    };
  }

  return {
    title: offer.title || '',
    description: offer.description || '',
    location: offer.location || '',
    duration_months:
      offer.duration_months !== null && offer.duration_months !== undefined
        ? String(offer.duration_months)
        : '',
    type: offer.type || 'STAGE',
    deadline: offer.deadline ? String(offer.deadline).slice(0, 10) : '',
    skills: Array.isArray(offer.skills) ? [...offer.skills] : [],
    university_ids: Array.isArray(offer.restricted_universities)
      ? offer.restricted_universities.map((u) => Number(u.id))
      : [],
  };
}

// Example: formToPayload({ title: ' Stage React ', location: '', duration_months: '6', type: 'STAGE', deadline: '', skills: ['react'], university_ids: [2] }) -> { title: 'Stage React', location: null, duration_months: 6, type: 'STAGE', deadline: null, skills: ['react'], university_ids: [2] }
export function formToPayload(values = {}) {
  const trimmedLocation = String(values.location ?? '').trim();
  const trimmedDeadline = String(values.deadline ?? '').trim();

  return {
    title: String(values.title ?? '').trim(),
    description: String(values.description ?? '').trim(),
    location: trimmedLocation || null,
    duration_months: Number(values.duration_months),
    type: values.type,
    deadline: trimmedDeadline || null,
    skills: Array.isArray(values.skills) ? values.skills : [],
    university_ids: Array.isArray(values.university_ids)
      ? values.university_ids.map(Number)
      : [],
  };
}
