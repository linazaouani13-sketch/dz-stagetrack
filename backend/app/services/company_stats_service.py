from datetime import datetime, time, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.application import Application
from app.models.enums import ApplicationStatus, OfferStatus
from app.models.offer import Offer
from app.models.student_profile import StudentProfile
from app.schemas.company import (
    CompanyStatsResponse,
    DailyCount,
    RecentApplicationItem,
)
from app.services.company_service import require_company_profile


def get_company_stats(db: Session, user_id: int) -> CompanyStatsResponse:
    company = require_company_profile(db, user_id)

    offer_rows = db.execute(
        select(Offer.status, func.count(Offer.id))
        .where(Offer.company_id == company.id)
        .group_by(Offer.status)
    ).all()
    offer_counts = {status: int(count) for status, count in offer_rows}
    open_offers = offer_counts.get(OfferStatus.OPEN, 0)
    closed_offers = offer_counts.get(OfferStatus.CLOSED, 0)

    app_rows = db.execute(
        select(Application.status, func.count(Application.id))
        .join(Offer, Application.offer_id == Offer.id)
        .where(Offer.company_id == company.id)
        .group_by(Application.status)
    ).all()
    raw_by_status = {status: int(count) for status, count in app_rows}
    by_status = {status: raw_by_status.get(status, 0) for status in ApplicationStatus}
    total_applications = sum(by_status.values())

    today_utc = datetime.now(timezone.utc).date()
    start_date = today_utc - timedelta(days=6)
    start_dt = datetime.combine(start_date, time.min, tzinfo=timezone.utc)

    day_rows = db.execute(
        select(func.date(Application.applied_at), func.count(Application.id))
        .join(Offer, Application.offer_id == Offer.id)
        .where(
            Offer.company_id == company.id,
            Application.applied_at >= start_dt,
        )
        .group_by(func.date(Application.applied_at))
    ).all()
    counts_by_day: dict[str, int] = {}
    for day_val, count in day_rows:
        day_str = day_val.isoformat() if hasattr(day_val, "isoformat") else str(day_val)
        counts_by_day[day_str] = int(count)

    last_7_days = [
        DailyCount(
            date=(start_date + timedelta(days=offset)).isoformat(),
            count=counts_by_day.get(
                (start_date + timedelta(days=offset)).isoformat(), 0
            ),
        )
        for offset in range(7)
    ]

    recent_rows = db.execute(
        select(
            Application.id,
            StudentProfile.first_name,
            StudentProfile.last_name,
            Offer.id,
            Offer.title,
            Application.status,
            Application.applied_at,
        )
        .join(Offer, Application.offer_id == Offer.id)
        .join(StudentProfile, Application.student_id == StudentProfile.id)
        .where(Offer.company_id == company.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(5)
    ).all()

    recent_applications = [
        RecentApplicationItem(
            id=app_id,
            student_name=f"{first_name} {last_name}".strip(),
            offer_id=offer_id,
            offer_title=offer_title,
            status=app_status,
            applied_at=applied_at,
        )
        for (
            app_id,
            first_name,
            last_name,
            offer_id,
            offer_title,
            app_status,
            applied_at,
        ) in recent_rows
    ]

    return CompanyStatsResponse(
        open_offers=open_offers,
        closed_offers=closed_offers,
        total_applications=total_applications,
        by_status=by_status,
        last_7_days=last_7_days,
        recent_applications=recent_applications,
    )
