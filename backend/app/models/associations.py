from sqlalchemy import Column, ForeignKey, Integer, Table

from app.core.database import Base

student_skills = Table(
    "student_skills",
    Base.metadata,
    Column(
        "student_id",
        Integer,
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
    Column(
        "skill_id",
        Integer,
        ForeignKey("skills.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
)

offer_skills = Table(
    "offer_skills",
    Base.metadata,
    Column(
        "offer_id",
        Integer,
        ForeignKey("offers.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
    Column(
        "skill_id",
        Integer,
        ForeignKey("skills.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
)

offer_universities = Table(
    "offer_universities",
    Base.metadata,
    Column(
        "offer_id",
        Integer,
        ForeignKey("offers.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
    Column(
        "university_id",
        Integer,
        ForeignKey("universities.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    ),
)
