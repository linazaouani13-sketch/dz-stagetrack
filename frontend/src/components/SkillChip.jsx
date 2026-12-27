// Small rounded outlined chip for displaying technical skills.
export default function SkillChip({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-text">
      {children}
    </span>
  );
}
