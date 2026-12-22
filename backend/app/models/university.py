from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.associations import offer_universities

if TYPE_CHECKING:
    from app.models.offer import Offer
    from app.models.student_profile import StudentProfile


class University(Base):
    __tablename__ = "universities"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)

    students: Mapped[list["StudentProfile"]] = relationship(back_populates="university")
    restricted_offers: Mapped[list["Offer"]] = relationship(
        secondary=offer_universities, back_populates="restricted_universities"
    )
