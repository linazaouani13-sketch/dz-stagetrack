export const STATUS_ORDER = [
  'RECUE',
  'EN_ETUDE',
  'ENTRETIEN',
  'ACCEPTEE',
  'REFUSEE',
];

export const STATUS_LABELS = {
  RECUE: 'Reçue',
  EN_ETUDE: 'En étude',
  ENTRETIEN: 'Entretien',
  ACCEPTEE: 'Acceptée',
  REFUSEE: 'Refusée',
};

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/*
 * Example:
 * countByStatus([{ status: 'RECUE' }, { status: 'RECUE' }, { status: 'ENTRETIEN' }])
 * -> { RECUE: 2, EN_ETUDE: 0, ENTRETIEN: 1, ACCEPTEE: 0, REFUSEE: 0 }
 */
export function countByStatus(items) {
  const counts = {
    RECUE: 0,
    EN_ETUDE: 0,
    ENTRETIEN: 0,
    ACCEPTEE: 0,
    REFUSEE: 0,
  };

  if (!Array.isArray(items)) {
    return counts;
  }

  for (const item of items) {
    if (item?.status && Object.hasOwn(counts, item.status)) {
      counts[item.status] += 1;
    }
  }

  return counts;
}

/*
 * Examples:
 * buildTimeline('RECUE', '2026-12-01T10:00:00Z', '2026-12-01T10:00:00Z')
 * -> [
 *   { key: 'RECUE', label: 'Reçue', state: 'current', date: '2026-12-01T10:00:00Z', hint: 'Étape en cours' },
 *   { key: 'EN_ETUDE', label: 'En étude', state: 'pending', date: null, hint: 'À venir' },
 *   { key: 'ENTRETIEN', label: 'Entretien', state: 'pending', date: null, hint: 'À venir' },
 *   { key: 'DECISION', label: 'Décision', state: 'pending', date: null, hint: 'À venir' },
 * ]
 *
 * buildTimeline('REFUSEE', '2026-12-01T10:00:00Z', '2026-12-05T14:00:00Z')
 * -> steps 1..3 state 'done' ('Étape validée'), step 4 { label: 'Refusée', state: 'rejected', date: '2026-12-05T14:00:00Z', hint: 'Candidature refusée' }
 */
export function buildTimeline(status, appliedAt, updatedAt) {
  const isAccepted = status === 'ACCEPTEE';
  const isRejected = status === 'REFUSEE';

  const stateByStage = {
    RECUE: ['current', 'pending', 'pending', 'pending'],
    EN_ETUDE: ['done', 'current', 'pending', 'pending'],
    ENTRETIEN: ['done', 'done', 'current', 'pending'],
    ACCEPTEE: ['done', 'done', 'done', 'done'],
    REFUSEE: ['done', 'done', 'done', 'rejected'],
  };

  const states = stateByStage[status] || stateByStage.RECUE;

  const baseSteps = [
    { key: 'RECUE', label: 'Reçue' },
    { key: 'EN_ETUDE', label: 'En étude' },
    { key: 'ENTRETIEN', label: 'Entretien' },
    {
      key: 'DECISION',
      label: isAccepted ? 'Acceptée' : isRejected ? 'Refusée' : 'Décision',
    },
  ];

  return baseSteps.map((step, index) => {
    const state = states[index];
    let hint = 'À venir';
    if (index === 3 && isAccepted) {
      hint = 'Candidature acceptée';
    } else if (index === 3 && isRejected) {
      hint = 'Candidature refusée';
    } else if (state === 'done') {
      hint = 'Étape validée';
    } else if (state === 'current') {
      hint = 'Étape en cours';
    }

    let date = null;
    if (index === 0) {
      date = appliedAt || null;
    } else if (
      state === 'current' ||
      (index === 3 && (isAccepted || isRejected))
    ) {
      date = updatedAt || null;
    }

    return {
      key: step.key,
      label: step.label,
      state,
      date,
      hint,
    };
  });
}

/*
 * Example:
 * filterApplications(items, { status: 'ENTRETIEN', query: 'developpeur' })
 * -> items matching status === 'ENTRETIEN' whose offer.title or offer.company_name contains 'developpeur'
 */
export function filterApplications(items, { status = null, query = '' } = {}) {
  if (!Array.isArray(items)) {
    return [];
  }

  const normalizedQuery = normalizeText(query);

  return items.filter((item) => {
    if (status && item.status !== status) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const title = normalizeText(item.offer?.title);
    const company = normalizeText(
      item.offer?.company_name || item.offer?.company?.name,
    );
    return title.includes(normalizedQuery) || company.includes(normalizedQuery);
  });
}
