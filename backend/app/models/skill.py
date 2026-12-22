from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.database import Base
from app.models.associations import offer_skills, student_skills

if TYPE_CHECKING:
    from app.models.offer import Offer
    from app.models.student_profile import StudentProfile


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)

    students: Mapped[list["StudentProfile"]] = relationship(
        secondary=student_skills, back_populates="skills"
    )
    offers: Mapped[list["Offer"]] = relationship(
        secondary=offer_skills, back_populates="skills"
    )

    @validates("name")
    def normalize_name(self, _key: str, value: str) -> str:
        return value.strip().lower()
