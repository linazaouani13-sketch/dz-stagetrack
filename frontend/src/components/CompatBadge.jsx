// Mint pill displaying a skill match percentage; hidden when score is null.
export default function CompatBadge({ score }) {
  if (score === null || score === undefined) {
    return null;
  }

  return (
    <span className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
      {score} % compatible
    </span>
  );
}
