import { CheckSquare } from 'lucide-react';

// Brand mark with a rounded square icon and the DZ-StageTrack wordmark.
export default function Logo({ variant = 'dark' }) {
  const isLight = variant === 'light';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
          isLight ? 'bg-accent text-white' : 'bg-primary text-white'
        }`}
      >
        <CheckSquare className="h-5 w-5" aria-hidden="true" />
      </span>
      <span
        className={`font-heading text-lg font-bold tracking-tight ${
          isLight ? 'text-white' : 'text-text'
        }`}
      >
        DZ-StageTrack
      </span>
    </span>
  );
}
