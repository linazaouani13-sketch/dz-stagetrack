import { Filter } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchSkillSuggestions } from '../api/offers';
import Button from './Button';
import Card from './Card';
import Input from './Input';

// Collapsible offer filter panel for location, offer type, and skill with API-backed suggestions.
export default function OfferFilters({
  location,
  type,
  skill,
  hasActiveFilters,
  activeFilterCount,
  onLocationChange,
  onTypeChange,
  onSkillChange,
  onReset,
}) {
  const [open, setOpen] = useState(false);
  const [skillSuggestions, setSkillSuggestions] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await fetchSkillSuggestions(skill, controller.signal);
        setSkillSuggestions(
          items
            .map((item) => (typeof item === 'string' ? item : item?.name))
            .filter(Boolean),
        );
      } catch {
        // Ignore suggestion lookup errors; the user can still type freely.
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [skill]);

  return (
    <div className="space-y-3">
      <div className="lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="offer-filters-panel"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex min-h-12 w-full items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text hover:bg-bg"
        >
          <span className="inline-flex items-center gap-2">
            <Filter className="h-4 w-4 text-accent-text" aria-hidden="true" />
            <span>Filtres</span>
          </span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent-text">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <Card
        id="offer-filters-panel"
        className={`${open ? 'block' : 'hidden'} space-y-5 lg:block`}
      >
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-text">
            Filtres
          </h2>
        </div>

        <Input
          label="Localisation"
          value={location}
          onChange={(e) => onLocationChange(e.target.value)}
          placeholder="Ex. Alger"
        />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="filter-type"
            className="text-sm font-medium text-text"
          >
            Type de stage
          </label>
          <select
            id="filter-type"
            value={type}
            onChange={(e) => onTypeChange(e.target.value)}
            className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-text focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <option value="">Tous les types</option>
            <option value="STAGE">Stage</option>
            <option value="PFE">PFE</option>
          </select>
        </div>

        <div>
          <Input
            label="Compétence"
            value={skill}
            onChange={(e) => onSkillChange(e.target.value)}
            placeholder="Ex. python"
            list="offer-skill-suggestions"
          />
          <datalist id="offer-skill-suggestions">
            {skillSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        {hasActiveFilters && (
          <Button variant="secondary" onClick={onReset} className="w-full">
            Réinitialiser les filtres
          </Button>
        )}
      </Card>
    </div>
  );
}
