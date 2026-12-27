/*
 * Examples:
 * formatRelativeDate('2026-12-27T10:00:00Z', new Date('2026-12-27T12:00:00Z')) -> "Aujourd'hui"
 * formatRelativeDate('2026-12-26T10:00:00Z', new Date('2026-12-27T12:00:00Z')) -> "Hier"
 * formatRelativeDate('2026-12-24T10:00:00Z', new Date('2026-12-27T12:00:00Z')) -> "Il y a 3 jours"
 * formatRelativeDate('2026-12-13T10:00:00Z', new Date('2026-12-27T12:00:00Z')) -> "Il y a 2 semaines"
 * formatRelativeDate('2026-10-20T10:00:00Z', new Date('2026-12-27T12:00:00Z')) -> "Il y a 2 mois"
 */
export function formatRelativeDate(isoDate, now = new Date()) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.floor(
    (startOfToday.getTime() - startOfDate.getTime()) / 86400000,
  );

  if (diffDays <= 0) {
    return "Aujourd'hui";
  }
  if (diffDays === 1) {
    return 'Hier';
  }
  if (diffDays <= 6) {
    return `Il y a ${diffDays} jours`;
  }
  const weeks = Math.floor(diffDays / 7);
  if (weeks === 1) {
    return 'Il y a 1 semaine';
  }
  if (weeks <= 4) {
    return `Il y a ${weeks} semaines`;
  }
  const months = Math.max(1, Math.floor(diffDays / 30));
  return `Il y a ${months} mois`;
}

export function getInitials(name) {
  if (!name || !String(name).trim()) {
    return '?';
  }
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
}

export function formatDuration(months) {
  if (months === null || months === undefined || Number(months) <= 0) {
    return null;
  }
  return `${months} mois`;
}

export function formatDeadline(isoDate) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return `Date limite : ${formatted}`;
}
