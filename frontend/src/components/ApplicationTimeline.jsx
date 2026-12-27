import { Check, X } from 'lucide-react';
import { buildTimeline } from '../utils/applications';

function formatLongDate(isoDate) {
  if (!isoDate) {
    return null;
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
  }).format(date);
}

// Vertical 4-step progress stepper derived from an application's status and timestamps.
export default function ApplicationTimeline({ status, appliedAt, updatedAt }) {
  const steps = buildTimeline(status, appliedAt, updatedAt);

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const formattedDate = formatLongDate(step.date);
        const lineCompleted = step.state === 'done';

        return (
          <li
            key={step.key}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute top-7 left-3.5 h-[calc(100%-1.5rem)] w-0.5 ${
                  lineCompleted ? 'bg-accent' : 'bg-border'
                }`}
              />
            )}

            <span
              aria-hidden="true"
              className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                step.state === 'done'
                  ? 'bg-accent text-white'
                  : step.state === 'current'
                    ? 'border-2 border-accent bg-surface ring-4 ring-accent-soft'
                    : step.state === 'rejected'
                      ? 'bg-error text-white'
                      : 'border-2 border-border bg-surface'
              }`}
            >
              {step.state === 'done' && <Check className="h-4 w-4" />}
              {step.state === 'rejected' && <X className="h-4 w-4" />}
              {step.state === 'current' && (
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
              )}
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-text">
                  {step.label}
                  <span className="sr-only"> ({step.hint})</span>
                </p>
                {formattedDate && (
                  <time dateTime={step.date} className="text-xs text-muted">
                    {formattedDate}
                  </time>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted">{step.hint}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
