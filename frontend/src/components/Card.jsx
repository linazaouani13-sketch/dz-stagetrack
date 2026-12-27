// Rounded surface container with 1px border and soft shadow.
export default function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-border bg-surface p-6 shadow-xs ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
