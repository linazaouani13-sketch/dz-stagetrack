from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.skill import Skill
from app.models.specialty import Specialty
from app.models.university import University
from app.schemas.reference import SkillResponse, SpecialtyResponse, UniversityResponse

router = APIRouter(tags=["reference"])


@router.get("/universities", response_model=list[UniversityResponse])
def list_universities(db: Session = Depends(get_db)) -> list[University]:
    return list(db.scalars(select(University).order_by(University.name)).all())


@router.get("/specialties", response_model=list[SpecialtyResponse])
def list_specialties(db: Session = Depends(get_db)) -> list[Specialty]:
    return list(db.scalars(select(Specialty).order_by(Specialty.name)).all())


@router.get("/skills", response_model=list[SkillResponse])
def list_skills(
    q: str | None = Query(default=None, max_length=40),
    db: Session = Depends(get_db),
) -> list[Skill]:
    query = select(Skill)
    if q is not None:
        prefix = q.strip().lower()
        if prefix:
            query = query.where(Skill.name.startswith(prefix))
    query = query.order_by(Skill.name).limit(20)
    return list(db.scalars(query).all())
