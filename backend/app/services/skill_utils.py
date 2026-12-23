from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.skill import Skill
from app.services.reference_import_service import collapse_spaces

MAX_SKILLS_PER_STUDENT = 30
MAX_SKILL_NAME_LENGTH = 40


class InvalidSkillsError(Exception):
    """Raised when a skills list violates validation rules."""


def normalize_skills(
    raw_skills: Sequence[str],
    max_skills: int = MAX_SKILLS_PER_STUDENT,
    max_length: int = MAX_SKILL_NAME_LENGTH,
) -> list[str]:
    normalized: list[str] = []
    seen: set[str] = set()

    for raw_skill in raw_skills:
        name = collapse_spaces(raw_skill).lower()
        if not name:
            raise InvalidSkillsError("Skill name cannot be empty")
        if len(name) > max_length:
            raise InvalidSkillsError(
                f"Skill name cannot exceed {max_length} characters"
            )
        if name not in seen:
            seen.add(name)
            normalized.append(name)

    if len(normalized) > max_skills:
        raise InvalidSkillsError(f"At most {max_skills} skills are allowed")

    return normalized


def get_or_create_skills(db: Session, skill_names: Sequence[str]) -> list[Skill]:
    if not skill_names:
        return []

    existing_skills = db.scalars(select(Skill).where(Skill.name.in_(skill_names))).all()
    skills_by_name = {skill.name: skill for skill in existing_skills}

    resolved_skills: list[Skill] = []
    for name in skill_names:
        skill = skills_by_name.get(name)
        if skill is None:
            skill = Skill(name=name)
            db.add(skill)
            skills_by_name[name] = skill
        resolved_skills.append(skill)

    return resolved_skills
