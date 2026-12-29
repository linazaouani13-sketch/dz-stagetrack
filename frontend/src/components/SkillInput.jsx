import { X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { fetchSkillSuggestions } from '../api/offers';
import { normalizeSkill } from '../utils/profile';
import Button from './Button';
import Input from './Input';
import SkillChip from './SkillChip';

const MAX_SKILL_LENGTH = 40;

// Reusable skill chip editor with debounced /skills?q= datalist suggestions and max limit.
export default function SkillInput({
  skills = [],
  onChange,
  max = 15,
  error,
  disabled = false,
  inputId,
}) {
  const generatedId = useId();
  const resolvedInputId = inputId || generatedId;
  const datalistId = `${resolvedInputId}-suggestions`;

  const [inputValue, setInputValue] = useState('');
  const [localError, setLocalError] = useState(null);
  const [suggestions, setSuggestions] = useState([]);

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
        // Ignore suggestion lookup errors (e.g. abort or temporary network issue).
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputValue]);

  const visibleSuggestions = inputValue.trim() ? suggestions : [];
  const displayedError = localError || error;

  function handleAdd() {
    setLocalError(null);
    const normalized = normalizeSkill(inputValue);
    if (!normalized) {
      setLocalError('Veuillez saisir une compétence.');
      return;
    }
    if (normalized.length > MAX_SKILL_LENGTH) {
      setLocalError(
        `Une compétence ne doit pas dépasser ${MAX_SKILL_LENGTH} caractères.`,
      );
      return;
    }
    if (skills.includes(normalized)) {
      setLocalError('Cette compétence est déjà ajoutée.');
      return;
    }
    if (skills.length >= max) {
      setLocalError(`Vous pouvez ajouter au maximum ${max} compétences.`);
      return;
    }

    onChange([...skills, normalized]);
    setInputValue('');
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  }

  function handleRemove(skillToRemove) {
    setLocalError(null);
    onChange(skills.filter((item) => item !== skillToRemove));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={resolvedInputId}
          className="text-sm font-medium text-text"
        >
          Compétences requises
        </label>
        <span className="text-xs text-muted">
          {skills.length} / {max}
        </span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Input
            id={resolvedInputId}
            name="skills"
            value={inputValue}
            disabled={disabled}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (localError) {
                setLocalError(null);
              }
            }}
            onKeyDown={handleKeyDown}
            error={displayedError}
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
          type="button"
          variant="secondary"
          disabled={disabled || skills.length >= max}
          onClick={handleAdd}
        >
          Ajouter
        </Button>
      </div>

      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <SkillChip key={skill}>
              <span className="inline-flex items-center gap-1.5">
                <span>{skill}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemove(skill)}
                  aria-label={`Retirer ${skill}`}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted transition hover:bg-bg hover:text-text disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            </SkillChip>
          ))}
        </div>
      )}
    </div>
  );
}
