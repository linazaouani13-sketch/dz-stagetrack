const GITHUB_USERNAME_RE =
  /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

export const CV_TYPE_LABELS = {
  EDUCATION: 'Formation',
  EXPERIENCE: 'Expérience',
  PROJECT: 'Projet',
};

// Example: normalizeSkill('  React   JS ') -> 'react js'
export function normalizeSkill(text) {
  return String(text ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

// Example: validateGithubUsername('@octo-cat') -> null; validateGithubUsername('-bad') -> 'Nom d’utilisateur GitHub invalide...'
export function validateGithubUsername(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  if (!trimmed) {
    return null;
  }
  const cleaned = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
  if (!cleaned || !GITHUB_USERNAME_RE.test(cleaned)) {
    return "Nom d'utilisateur GitHub invalide (1 à 39 caractères, lettres, chiffres et tirets simples, sans commencer ni finir par un tiret).";
  }
  return null;
}

// Example: validateProfileForm({ first_name: '', last_name: 'Ali', university_id: '1', specialty_id: '2', github_username: '', bio: '' }) -> { first_name: 'Le prénom est obligatoire.' }
export function validateProfileForm({
  first_name,
  last_name,
  university_id,
  specialty_id,
  github_username,
  bio,
} = {}) {
  const errors = {};

  const trimmedFirst = String(first_name ?? '').trim();
  if (!trimmedFirst) {
    errors.first_name = 'Le prénom est obligatoire.';
  } else if (trimmedFirst.length > 100) {
    errors.first_name = 'Le prénom ne doit pas dépasser 100 caractères.';
  }

  const trimmedLast = String(last_name ?? '').trim();
  if (!trimmedLast) {
    errors.last_name = 'Le nom est obligatoire.';
  } else if (trimmedLast.length > 100) {
    errors.last_name = 'Le nom ne doit pas dépasser 100 caractères.';
  }

  if (!university_id) {
    errors.university_id = "L'université est obligatoire.";
  }

  if (!specialty_id) {
    errors.specialty_id = 'La spécialité est obligatoire.';
  }

  const githubError = validateGithubUsername(github_username);
  if (githubError) {
    errors.github_username = githubError;
  }

  if (bio && String(bio).length > 1000) {
    errors.bio = 'La bio ne doit pas dépasser 1000 caractères.';
  }

  return errors;
}

// Example: validateCvEntry({ type: 'PROJECT', title: '', start_date: '2025-01-01', end_date: '2024-12-01' }) -> { title: '...', end_date: '...' }
export function validateCvEntry({
  type,
  title,
  organization,
  start_date,
  end_date,
  description,
} = {}) {
  const errors = {};

  if (!type || !CV_TYPE_LABELS[type]) {
    errors.type = 'Le type est obligatoire.';
  }

  const trimmedTitle = String(title ?? '').trim();
  if (!trimmedTitle) {
    errors.title = 'Le titre est obligatoire.';
  } else if (trimmedTitle.length > 150) {
    errors.title = 'Le titre ne doit pas dépasser 150 caractères.';
  }

  if (organization && String(organization).trim().length > 200) {
    errors.organization = "L'organisation ne doit pas dépasser 200 caractères.";
  }

  const trimmedStart = String(start_date ?? '').trim();
  if (!trimmedStart) {
    errors.start_date = 'La date de début est obligatoire.';
  }

  const trimmedEnd = String(end_date ?? '').trim();
  if (trimmedStart && trimmedEnd && trimmedEnd < trimmedStart) {
    errors.end_date =
      'La date de fin ne peut pas être antérieure à la date de début.';
  }

  if (description && String(description).length > 2000) {
    errors.description = 'La description ne doit pas dépasser 2000 caractères.';
  }

  return errors;
}
