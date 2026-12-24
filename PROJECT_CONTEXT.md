# PROJECT_CONTEXT: DZ-StageTrack

## 1. Objective
Web portal for internships/PFE in Algeria. Students build a profile and structured CV, browse offers, apply in one click and track applications. Companies publish offers and move applications through a hiring pipeline. University project (Génie Logiciel 2025/2026, Project 4), 4 weeks, 2 sprints of 2 weeks.

## 2. Mandatory business rules
1. Application lifecycle (strict state machine): Reçue -> En étude -> Entretien -> Acceptée / Refusée. No illegal transitions. A company can restrict an offer to partner universities.
2. Matching score: percentage of the offer's required skill tags that the student has (normalized tags). Formula is an assumption to confirm with the professor.
3. Import of a normalized CSV/JSON of university specialties (clean dropdowns).
4. GitHub enrichment: call api.github.com/users/{username}, show public repos and main languages, cache in DB, short timeout, graceful failure.

## 3. Roles
- Student, Company. (Admin: not in the subject, to confirm with the professor.)

## 4. Technology stack
- Backend: Python, FastAPI, SQLAlchemy, Alembic, Pydantic, JWT, bcrypt, httpx, pytest, black, ruff.
- Database: PostgreSQL on Neon.
- Frontend: React + Vite, Tailwind CSS, Context API, ESLint, Prettier.
- CI: GitHub Actions (lint, tests, build).
- Deployment: Vercel (frontend), Render (backend), Neon (database). Free tiers only.

## 5. Architecture
React -> HTTPS/JSON -> FastAPI -> SQLAlchemy -> PostgreSQL; FastAPI -> GitHub API (cached).
Backend layers: routes (HTTP only) -> services (business logic) -> models/repositories (DB). No business logic in routes.
Folders: backend/, frontend/, docs/. Secrets only in .env (ignored by Git), template in .env.example.

## 6. Database entities (draft, to finalize in the class diagram)
User, StudentProfile, CompanyProfile, Offer, Application, Skill, University, Specialty.

## 7. Technical decisions
- FastAPI chosen over Django (auto /docs, explicit layers, easier to explain at the defense).
- Context API chosen over Zustand (simpler).
- Never push to main: branches feat/..., fix/..., docs/... and Pull Requests.

## 8. Team and responsibilities
- Role A, Backend core: auth, RBAC, application state machine, related tests.
- Role B, Frontend: React pages, API client, loading/error UI.
- Role C, Data and integrations: models, migrations, seed, specialties import, matching score, GitHub enrichment, CI.
- Current situation: one member is working alone for now; roles are kept in the tickets so teammates can take over.

## 9. Current phase
Sprint 1 ending, backend business rules in progress.

## 10. Completed tasks
- Repo structure, .gitignore, .env.example
- Public Kanban board with Sprint field
- Use Case diagram (docs/use-case.md)
- Class diagram (docs/class-diagram.md) and state diagram (docs/state-diagram.md)
- Design proposal (3 screens: offers list, my applications, company applications pipeline; green accent, Inter font, French UI)
- Backend skeleton and frontend skeleton
- Database models and Alembic migration
- Authentication (JWT + bcrypt)
- Student profile, CV, skills, and reference data import
- Company profile and offers

## 11. Pending tasks
- Applications with state machine
- Matching score
- GitHub enrichment
- Frontend pages
- Tests and CI
- Deployment
- ADR, DEPLOYMENT, sprint reports, slides

## 12. Known bugs and open questions
- None yet.
- To confirm with the professor: Admin role, matching formula, structured CV contents.
