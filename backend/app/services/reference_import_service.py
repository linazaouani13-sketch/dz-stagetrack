import csv
import json
import re
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.specialty import Specialty
from app.models.university import University

_WHITESPACE_RE = re.compile(r"\s+")


@dataclass(frozen=True)
class RejectedRow:
    row: dict[str, Any]
    reason: str


@dataclass
class ImportReport:
    inserted: int = 0
    skipped: int = 0
    rejected: list[RejectedRow] = field(default_factory=list)


def collapse_spaces(value: str) -> str:
    return _WHITESPACE_RE.sub(" ", value.strip())


def clean_reference_rows(
    rows: Sequence[Mapping[str, Any]],
    secondary_key: str,
) -> tuple[list[dict[str, str | None]], list[RejectedRow]]:
    cleaned: list[dict[str, str | None]] = []
    rejected: list[RejectedRow] = []
    seen_names: set[str] = set()

    for raw_row in rows:
        raw_name = raw_row.get("name")
        name = collapse_spaces(str(raw_name)) if raw_name is not None else ""
        if not name:
            rejected.append(RejectedRow(row=dict(raw_row), reason="empty name"))
            continue

        key = name.lower()
        if key in seen_names:
            rejected.append(RejectedRow(row=dict(raw_row), reason="duplicate name"))
            continue

        seen_names.add(key)

        raw_secondary = raw_row.get(secondary_key)
        secondary_value: str | None = None
        if raw_secondary is not None:
            normalized_secondary = collapse_spaces(str(raw_secondary))
            if normalized_secondary:
                secondary_value = normalized_secondary

        cleaned.append({"name": name, secondary_key: secondary_value})

    return cleaned, rejected


def load_universities_json(path: Path) -> list[dict[str, Any]]:
    with path.open("r", encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, list):
        raise ValueError("universities.json must contain a list of objects")
    return data


def load_specialties_csv(path: Path) -> list[dict[str, Any]]:
    with path.open("r", encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def import_reference_rows(
    db: Session,
    model: type[University] | type[Specialty],
    rows: Sequence[Mapping[str, Any]],
    secondary_key: str,
) -> ImportReport:
    cleaned_rows, rejected_rows = clean_reference_rows(rows, secondary_key)
    report = ImportReport(rejected=rejected_rows)

    existing_items = db.scalars(select(model)).all()
    existing_by_key = {
        collapse_spaces(item.name).lower(): item for item in existing_items
    }

    for row in cleaned_rows:
        name = row["name"]
        assert name is not None
        key = name.lower()
        if key in existing_by_key:
            report.skipped += 1
            continue

        item = model(name=name, **{secondary_key: row[secondary_key]})
        db.add(item)
        existing_by_key[key] = item
        report.inserted += 1

    db.commit()
    return report


def import_universities_from_file(db: Session, path: Path) -> ImportReport:
    rows = load_universities_json(path)
    return import_reference_rows(db, University, rows, secondary_key="city")


def import_specialties_from_file(db: Session, path: Path) -> ImportReport:
    rows = load_specialties_csv(path)
    return import_reference_rows(db, Specialty, rows, secondary_key="field")
