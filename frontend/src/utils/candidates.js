/*
 * UI-only transition table. The backend is the real authority and this table
 * must stay identical to backend/app/services/application_rules.py (ALLOWED_TRANSITIONS).
 */
export const NEXT_ACTIONS = {
  RECUE: [{ to: 'EN_ETUDE', label: 'Passer en étude', variant: 'primary' }],
  EN_ETUDE: [
    { to: 'ENTRETIEN', label: 'Passer en entretien', variant: 'primary' },
  ],
  ENTRETIEN: [
    { to: 'ACCEPTEE', label: 'Accepter', variant: 'accent' },
    { to: 'REFUSEE', label: 'Refuser', variant: 'danger' },
  ],
  ACCEPTEE: [],
  REFUSEE: [],
};

// Example: getNextActions('RECUE') -> [{ to: 'EN_ETUDE', label: 'Passer en étude', variant: 'primary' }]
export function getNextActions(status) {
  return NEXT_ACTIONS[status] || [];
}

// Example: isFinal('ACCEPTEE') -> true; isFinal('EN_ETUDE') -> false
export function isFinal(status) {
  return status === 'ACCEPTEE' || status === 'REFUSEE';
}

// Example: needsConfirmation('REFUSEE') -> true; needsConfirmation('EN_ETUDE') -> false
export function needsConfirmation(toStatus) {
  return toStatus === 'ACCEPTEE' || toStatus === 'REFUSEE';
}

// Example: fullName({ first_name: 'Amina', last_name: 'Bensaid' }) -> 'Amina Bensaid'
export function fullName(student) {
  if (!student) {
    return 'Candidat';
  }
  const combined = [student.first_name, student.last_name]
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join(' ');
  return combined || 'Candidat';
}

// Example: pickDefaultOffer([{ id: 1, status: 'CLOSED' }, { id: 2, status: 'OPEN' }], '1') -> offer 1
export function pickDefaultOffer(offers, offerParam) {
  if (!Array.isArray(offers) || offers.length === 0) {
    return null;
  }

  if (offerParam !== null && offerParam !== undefined && offerParam !== '') {
    const targetId = Number(offerParam);
    if (Number.isFinite(targetId)) {
      const matched = offers.find((offer) => offer.id === targetId);
      if (matched) {
        return matched;
      }
    }
  }

  return offers.find((offer) => offer.status === 'OPEN') || offers[0];
}
