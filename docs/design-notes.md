# DZ-StageTrack — Design System & Frontend Notes

> Estimated from the reference design screenshots, adjust tokens in `frontend/src/index.css`.

## 1. Design Tokens (`frontend/src/index.css`)

All colors and fonts live in `@theme` inside `frontend/src/index.css` (Tailwind v4). Components reference token utility classes (`bg-primary`, `text-muted`, `border-border`, etc.) and never hard-code hex values.

### Colors
- **Primary (navy)**: `primary` (`#0B2B4B`), `primary-hover` (`#0A2340`)
- **Accent (teal)**: `accent` (`#17A082`) for icons/borders/large highlights, `accent-text` (`#0D7F67`) for readable small text/links, `accent-soft` (`#DDF4EE`) for mint backgrounds
- **Surfaces & text**: `bg` (`#F8FAFC`), `surface` (`#FFFFFF`), `sky` (`#DDEEFB`), `border` (`#E2E8F0`), `text` (`#0B2B4B`), `muted` (`#5B6B7B`)
- **Feedback**: `error` (`#B42318`) on `error-soft` (`#FDE8E8`); `success` (`#15803D`) on `success-soft` (`#E1F6E8`)
- **Application statuses**:
  - `RECUE`: `status-recue-text` (`#1D5F9E`) on `status-recue-bg` (`#E3F0FB`)
  - `EN_ETUDE`: `status-etude-text` (`#8A5A00`) on `status-etude-bg` (`#FFF1D6`)
  - `ENTRETIEN`: `status-entretien-text` (`#0D7F67`) on `status-entretien-bg` (`#DDF4EE`)
  - `ACCEPTEE`: `status-acceptee-text` (`#15803D`) on `status-acceptee-bg` (`#E1F6E8`)
  - `REFUSEE`: `status-refusee-text` (`#B42318`) on `status-refusee-bg` (`#FDE8E8`)

### Typography & Shape
- **Headings**: `Manrope` (weights 600, 700; tight tracking `-0.02em`)
- **Body**: `Inter` (loaded via Google Fonts in `frontend/index.html`, with `system-ui` fallback)
- **Eyebrows**: small uppercase text with wide tracking in `text-accent-text`
- **Shapes**: Cards `rounded-2xl` with 1px `border-border` and `shadow-xs`; buttons & inputs `rounded-xl` (~48px height `h-12`/`min-h-12`); badges & chips `rounded-full`
- **Focus**: visible `accent` focus ring on interactive elements

## 2. Reusable Components (`frontend/src/components/`)

- `Logo({ variant = 'dark' })` — brand mark + wordmark (`'dark'` or `'light'`)
- `Button({ children, variant = 'primary', arrow = false, loading = false, disabled = false, to, type = 'button', className })` — variants `primary | secondary | accent | ghost`, optional trailing arrow, spinner when loading, renders `<Link>` when `to` is set
- `Input({ label, error, helperText, icon, type = 'text', id, className })` — accessible label, leading icon, error `role="alert"`, password eye toggle
- `Alert({ variant = 'info', children, className })` — `error | success | info` (`role="alert"` on error)
- `Spinner({ size = 'md' })` — `sm | md`
- `ColdStartNotice({ visible })` — Render cold-start notice after 3s
- `PageHeader({ eyebrow, title, subtitle, actions })` — single `<h1>` per page
- `Card({ children, className })` — standard surface container
- `Badge({ children, className })` — neutral pill (offer types)
- `CompatBadge({ score })` — mint `"NN % compatible"` pill (hidden when `null`)
- `SkillChip({ children })` — outlined skill chip
- `Avatar({ initials, variant = 'sky', size = 'md' })` — `sky | navy`
- `StatusBadge({ status })` — `RECUE | EN_ETUDE | ENTRETIEN | ACCEPTEE | REFUSEE`

## 3. Layouts (`frontend/src/components/layouts/`)

- `PublicLayout`: sticky white top bar, responsive mobile menu, navy footer with `API : en ligne / hors ligne`
- `AuthLayout`: split-screen (navy branding panel on `lg+`, centered form on right)
- `AppLayout`: responsive left sidebar (role-specific nav + bottom CTA card) and top user bar
- `SmartLayout`: chooses `AppLayout` when logged in, `PublicLayout` otherwise

## 4. Future Page Patterns

### (a) Offers List (`/offers`)
- `PageHeader` with eyebrow `"OPPORTUNITÉS"` and `h1` `"Trouvez le stage qui vous ressemble."`
- Large rounded search bar
- Left filter `Card`: `Localisation`, `Type de stage`, `Compétences` (as chips)
- Two-column grid of offer `Card`s:
  - `Avatar` with company initials, company name, relative date (e.g. `"Il y a 2 jours"`)
  - Offer type `Badge` and `CompatBadge`
  - Offer title, meta row (location icon + city, duration icon + duration), `SkillChip`s
  - Footer with link `"Voir l'offre ↗"`

### (b) My Applications (`/applications`)
- Row of 5 count cards (`Reçue`, `En étude`, `Entretien`, `Acceptée`, `Refusée`) acting as toggleable status filters (`aria-pressed`)
- Client-side search field (accent- and case-insensitive across offer title and company name)
- Master-detail split view:
  - Left: list of applications (`Avatar`, title, company, `StatusBadge`, applied date)
  - Right: detail `Card` with `Avatar`, title, company, type `Badge`, `StatusBadge`, vertical 4-step `ApplicationTimeline` (`Reçue`, `En étude`, `Entretien`, `Décision` — completed steps teal with check, current step ringed with `aria-current="step"`, pending gray, rejected red with X; only `applied_at` on step 1 and `updated_at` on the current/final step), and `"Voir l'offre"` button
- Left out (not provided by `GET /students/me/applications`): `message`, `company_city`, interview date/time, intermediate step dates, and `"Contacter l'entreprise"`

### (c) Student Profile (`/profile`)
- `PageHeader` with eyebrow `"MON ESPACE"`, `h1` `"Mon profil"`, and subtitle
- **Creation mode**: when `GET /students/me/profile` returns `404` (or `409`), displays an info banner (`"Créez votre profil pour pouvoir postuler aux offres."`) and only the identity form; the Skills, CV, and GitHub cards remain locked (`"Enregistrez d'abord votre profil."`) and make no API calls until the profile is created
- **Two-column layout** on `lg+` (2/3 left: `Informations personnelles`, `Compétences`, `Parcours`; 1/3 right: `Projets GitHub`), stacked on small screens, with independent loading/error states per card:
  - `Informations personnelles`: `Prénom`, `Nom`, `Université`, `Spécialité`, `Nom d'utilisateur GitHub` (optional), `Bio` (with `0 / 1000` counter)
  - `Compétences`: `SkillChip`s with remove button, debounced `/skills?q=` datalist suggestions, max 30 skills, local edits saved in one `PUT /students/me/skills`
  - `Parcours`: CV entries (`Formation`, `Expérience`, `Projet`), add/edit `Dialog` and delete confirmation `Dialog`
  - `Projets GitHub`: reads cached `/students/me/github` first, explicit `"Actualiser depuis GitHub"` button, stale cache notice when `stale` is `true`, plain-text descriptions, and `https://` links with `rel="noopener noreferrer"`
- Left out (not provided by the API): profile completion percentage, profile photo upload, and CV file upload.

### (d) Company Pages (`/company/*`)
- `/company` redirects to `/company/offers`; sidebar exposes `Mes offres`, `Candidatures`, `Publier une offre`, and `Profil entreprise`
- **Company Profile (`/company/profile`)**: `PageHeader` + single `Card` form (`Nom de l'entreprise`, `Description`, `Site web`, `Ville`); when `GET /companies/me/profile` returns `404`/`409`, shows an info banner prompting profile creation and links to `/company/publish` after first creation
- **My Offers (`/company/offers`)**: paginated (`limit=12`) list of offer `Card`s with `OfferStatusBadge` (`Ouverte` / `Fermée` with icon + text), type `Badge`, location/duration/deadline meta, up to 5 `SkillChip`s (`+N`), university restriction summary, and actions (`Modifier`, `Fermer l'offre` / `Rouvrir l'offre` via confirmation `Dialog`, `Voir les candidatures`)
- **Publish & Edit Offer (`/company/publish`, `/company/offers/:id/edit`)**: shared `OfferForm` component (`Titre`, `Description`, `Localisation`, `Durée en mois`, `Type`, `Date limite`, `SkillInput` max 15, `UniversityPicker`); **empty-means-open-to-all rule** sends `university_ids: []` when no university is checked so the offer is open to all universities; edit mode reads from router state or `GET /companies/me/offers`
- Left out (not provided by the API): application counts per offer, salary, work mode, draft status, and offer preview.

### (e) Company Candidates (`/company/candidates`)
- `PageHeader` with eyebrow `"ESPACE ENTREPRISE"`, `h1` `"Candidatures reçues"`, and subtitle
- **Offer selector**: `Select` (`?offer=<id>`, defaulting to the first `OPEN` offer or first offer) paired with `OfferStatusBadge`; closed offers show a muted notice that existing candidates can still be processed
- **Status filter**: toggleable `aria-pressed` pills (`Toutes`, `Reçue`, `En étude`, `Entretien`, `Acceptée`, `Refusée`) stored in `?status=`, paginated (`limit=12`) via `Pagination`, with an `aria-live="polite"` total count line
- **State-machine actions**: each `CandidateCard` renders `Avatar`, `StatusBadge`, `CompatBadge`, up to 6 `SkillChip`s (`+N`), applied date, expandable `<details>` (`Détails` with motivation message and `matched`/`missing` skill chips), and transition buttons derived from `NEXT_ACTIONS` (matching `backend/app/services/application_rules.py`); `ACCEPTEE` and `REFUSEE` require confirmation via `Dialog`
- Left out (not provided by `GET /offers/{id}/applications`): `updated_at`, interview scheduling, messaging, student CV/GitHub, and per-status counts on filter buttons.

### (f) Google Sign-In (`/login`, `/register`)
- `GoogleSignInButton` renders nothing when `VITE_GOOGLE_CLIENT_ID` is empty, otherwise loads Google Identity Services dynamically once and sends the ID token credential to `POST /auth/google` (with the selected role on `/register`)
- Successful login or registration (password or Google) redirects `STUDENT` to `/dashboard` and `COMPANY` to `/company` (honoring any remembered route)

### (g) Student Overview (`/dashboard`) & Company Overview (`/company`)
- **Student Overview (`/dashboard`)**: independent blocks for application status counts, 4-step profile checklist (`progressbar` with text alternative), 3 latest applications, recent status updates (`updated_at > applied_at`), and top 3 compatible offers
- **Company Overview (`/company`)**: `GET /companies/me/stats` with 4 KPI cards (`Offres ouvertes`, `Offres fermées`, `Candidatures reçues`, `À traiter`), horizontal status breakdown bars + `sr-only` table, 7-day activity mini bar chart + `sr-only` table (`prefers-reduced-motion` respected), and up to 5 recent applications linking to `/company/candidates/:id`

### (h) Candidate Detail (`/company/candidates/:applicationId`)
- Two-column layout powered by `GET /applications/{id}`: student header, motivation message (`pre-line`), bio, CV entries on the left; skill compatibility (`CompatBadge` + matched/missing/other `SkillChip`s), cached GitHub projects (up to 5 repos, `https://` links only), `ApplicationTimeline`, and transition actions with confirmation `Dialog` on the right
- Left out (not provided by the API): student email/contact button, saved offers, unread notifications, interview scheduling, messaging, offer view counts, salary, work mode, and draft offers.

### (i) Not Built ("Later" List)
- Salary, work mode (remote/hybrid/on-site), interview scheduling, notifications, bookmarks, `"Vue d'ensemble"` dashboards, verification badges, offer view counts, draft offers, domain and company filters.
