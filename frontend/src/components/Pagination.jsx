import Button from './Button';

// Page navigation bar showing current page and previous/next controls.
export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination des offres"
      className="flex flex-wrap items-center justify-between gap-3 pt-2"
    >
      <Button
        variant="secondary"
        aria-label="Page précédente"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Précédent
      </Button>

      <p className="text-sm font-medium text-muted">
        Page {page} sur {totalPages}
      </p>

      <Button
        variant="secondary"
        aria-label="Page suivante"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Suivant
      </Button>
    </nav>
  );
}
