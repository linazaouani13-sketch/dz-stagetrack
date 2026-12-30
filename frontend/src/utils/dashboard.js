// Example: profileChecklist({ profile: { github_username: 'octocat' }, skills: ['a', 'b', 'c'], cv: [] }) -> { items: [...], doneCount: 3, totalCount: 4 }
export function profileChecklist({ profile, skills, cv } = {}) {
  const items = [
    {
      key: 'identity',
      label: 'Identité enregistrée',
      done: Boolean(profile),
      to: '/profile',
    },
    {
      key: 'skills',
      label: 'Au moins 3 compétences',
      done: Array.isArray(skills) && skills.length >= 3,
      to: '/profile',
    },
    {
      key: 'cv',
      label: 'Au moins une entrée de parcours',
      done: Array.isArray(cv) && cv.length >= 1,
      to: '/profile',
    },
    {
      key: 'github',
      label: "Nom d'utilisateur GitHub renseigné",
      done: Boolean(profile?.github_username),
      to: '/profile',
    },
  ];

  const doneCount = items.filter((item) => item.done).length;
  return { items, doneCount, totalCount: items.length };
}

// Example: recentUpdates([{ id: 1, applied_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-02T10:00:00Z' }], 5) -> [{ id: 1, ... }]
export function recentUpdates(applications, limit = 5) {
  if (!Array.isArray(applications)) {
    return [];
  }

  return applications
    .filter((app) => {
      if (!app?.applied_at || !app?.updated_at) {
        return false;
      }
      const appliedTime = new Date(app.applied_at).getTime();
      const updatedTime = new Date(app.updated_at).getTime();
      return (
        Number.isFinite(appliedTime) &&
        Number.isFinite(updatedTime) &&
        updatedTime > appliedTime
      );
    })
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    )
    .slice(0, limit);
}

// Example: recommendOffers([{ id: 1, match: { score: 80 } }, { id: 2, match: { score: 90 } }], new Set([2]), 3) -> [{ id: 1, ... }]
export function recommendOffers(offers, appliedOfferIds, limit = 3) {
  if (!Array.isArray(offers)) {
    return [];
  }

  const appliedSet =
    appliedOfferIds instanceof Set
      ? appliedOfferIds
      : new Set(appliedOfferIds || []);

  return offers
    .filter(
      (offer) =>
        offer?.match?.score !== null &&
        offer?.match?.score !== undefined &&
        !appliedSet.has(offer.id),
    )
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, limit);
}
