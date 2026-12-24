from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routes import (
    applications,
    auth,
    companies,
    health,
    offers,
    reference,
    students,
)

settings = get_settings()

allowed_origins = list(dict.fromkeys([settings.frontend_url, "http://localhost:5173"]))

app = FastAPI(title="DZ-StageTrack API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(reference.router)
app.include_router(students.router)
app.include_router(companies.router)
app.include_router(offers.router)
app.include_router(applications.router)
