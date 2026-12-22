from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.associations import student_skills

if TYPE_CHECKING:
    from app.models.application import Application
    from app.models.cv_entry import CvEntry
    from app.models.github_cache import GithubCache
    from app.models.skill import Skill
    from app.models.specialty import Specialty
    from app.models.university import University
    from app.models.user import User


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    university_id: Mapped[int] = mapped_column(
        ForeignKey("universities.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    specialty_id: Mapped[int] = mapped_column(
        ForeignKey("specialties.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    github_username: Mapped[str | None] = mapped_column(String(100), nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(back_populates="student_profile")
    university: Mapped["University"] = relationship(
        back_populates="students", lazy="selectin"
    )
    specialty: Mapped["Specialty"] = relationship(
        back_populates="students", lazy="selectin"
    )
    cv_entries: Mapped[list["CvEntry"]] = relationship(
        back_populates="student", cascade="all, delete-orphan"
    )
    github_cache: Mapped["GithubCache | None"] = relationship(
        back_populates="student", uselist=False, cascade="all, delete-orphan"
    )
    skills: Mapped[list["Skill"]] = relationship(
        secondary=student_skills, back_populates="students", lazy="selectin"
    )
    applications: Mapped[list["Application"]] = relationship(
        back_populates="student", cascade="all, delete-orphan"
    )
