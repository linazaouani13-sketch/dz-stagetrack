export default function Spinner() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
    />
  );
}
