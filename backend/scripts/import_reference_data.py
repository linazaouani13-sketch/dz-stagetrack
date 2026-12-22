from pathlib import Path

from app.core.database import SessionLocal
from app.services.reference_import_service import (
    ImportReport,
    import_specialties_from_file,
    import_universities_from_file,
)

DATA_DIR = Path(__file__).resolve().parent.parent / "app" / "data"


def _print_report(label: str, report: ImportReport) -> None:
    print(
        f"{label}: inserted={report.inserted}, "
        f"skipped={report.skipped}, rejected={len(report.rejected)}"
    )
    for item in report.rejected:
        print(f"  rejected ({item.reason}): {item.row}")


def main() -> None:
    db = SessionLocal()
    try:
        universities_report = import_universities_from_file(
            db, DATA_DIR / "universities.json"
        )
        specialties_report = import_specialties_from_file(
            db, DATA_DIR / "specialties.csv"
        )
    finally:
        db.close()

    _print_report("universities", universities_report)
    _print_report("specialties", specialties_report)


if __name__ == "__main__":
    main()
