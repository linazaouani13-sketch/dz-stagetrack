from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.associations import offer_skills, offer_universities
from app.models.enums import OfferStatus, OfferType

if TYPE_CHECKING:
    from app.models.application import Application
    from app.models.company_profile import CompanyProfile
    from app.models.skill import Skill
    from app.models.university import University


class Offer(Base):
    __tablename__ = "offers"

    id: Mapped[int] = mapped_column(primary_key=True)
    company_id: Mapped[int] = mapped_column(
        ForeignKey("company_profiles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str | None] = mapped_column(String(150), nullable=True)
    duration_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    type: Mapped[OfferType] = mapped_column(
        Enum(OfferType, native_enum=False, length=20), nullable=False
    )
    status: Mapped[OfferStatus] = mapped_column(
        Enum(OfferStatus, native_enum=False, length=20),
        default=OfferStatus.OPEN,
        index=True,
        nullable=False,
    )
    deadline: Mapped[date | None] = mapped_column(Date, index=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    company: Mapped["CompanyProfile"] = relationship(back_populates="offers")
    skills: Mapped[list["Skill"]] = relationship(
        secondary=offer_skills, back_populates="offers", lazy="selectin"
    )
    restricted_universities: Mapped[list["University"]] = relationship(
        secondary=offer_universities,
        back_populates="restricted_offers",
        lazy="selectin",
    )
    applications: Mapped[list["Application"]] = relationship(
        back_populates="offer", cascade="all, delete-orphan"
    )
