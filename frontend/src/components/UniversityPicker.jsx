import { useId } from 'react';

// Accessible checkbox fieldset for restricting an offer to specific partner universities.
export default function UniversityPicker({
  universities = [],
  selectedIds = [],
  onChange,
  disabled = false,
}) {
  const baseId = useId();
  const selectedSet = new Set(selectedIds.map(Number));

  function handleToggle(id) {
    const numericId = Number(id);
    if (selectedSet.has(numericId)) {
      onChange(selectedIds.filter((item) => Number(item) !== numericId));
    } else {
      onChange([...selectedIds, numericId]);
    }
  }

  return (
    <fieldset className="space-y-3 rounded-xl border border-border bg-bg/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="px-1 text-sm font-medium text-text">
          Universités partenaires
        </legend>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted">
            {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''}
          </span>
          <button
            type="button"
            disabled={disabled || selectedIds.length === 0}
            onClick={() => onChange([])}
            className="text-xs font-semibold text-accent-text hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            Tout désélectionner
          </button>
        </div>
      </div>

      <p className="text-xs text-muted">
        Aucune sélection : l&apos;offre est ouverte aux étudiants de toutes les
        universités.
      </p>

      {universities.length === 0 ? (
        <p className="text-xs text-muted">Aucune université disponible.</p>
      ) : (
        <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {universities.map((univ) => {
            const checkboxId = `${baseId}-univ-${univ.id}`;
            const checked = selectedSet.has(Number(univ.id));

            return (
              <label
                key={univ.id}
                htmlFor={checkboxId}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface p-2.5 text-sm transition hover:bg-bg"
              >
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => handleToggle(univ.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-accent"
                />
                <span className="min-w-0 leading-snug">
                  <span className="block font-medium text-text">
                    {univ.name}
                  </span>
                  {univ.city && (
                    <span className="block text-xs text-muted">
                      {univ.city}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
