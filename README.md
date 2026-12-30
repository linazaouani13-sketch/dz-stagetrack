# dz-stagetrack

![CI](https://github.com/linazaouani13-sketch/dz-stagetrack/actions/workflows/ci.yml/badge.svg)

## Project management

Kanban board:https://github.com/users/linazaouani13-sketch/projects/1/views/1

## Demo accounts

Run the seed script from `backend/` (after `alembic upgrade head`):

```bash
python -m scripts.seed
```

| Role | Email | Password |
| --- | --- | --- |
| COMPANY | company1@demo.dz | Demo1234! |
| COMPANY | company2@demo.dz | Demo1234! |
| COMPANY | company3@demo.dz | Demo1234! |
| STUDENT | student1@demo.dz | Demo1234! |
| STUDENT | student2@demo.dz | Demo1234! |
| STUDENT | student3@demo.dz | Demo1234! |
| STUDENT | student4@demo.dz | Demo1234! |
| STUDENT | student5@demo.dz | Demo1234! |

> All accounts, companies, and offers are fictional and provided for demonstration only.

## Intégration continue

Le workflow GitHub Actions (`.github/workflows/ci.yml`) s'exécute sur chaque `push` vers `main` et chaque `pull_request` ciblant `main`. Il vérifie en parallèle le lint, le formatage et les tests `pytest` du backend (avec des variables factices et SQLite en mémoire) ainsi que le lint, le formatage et le build Vite du frontend.

Pour lancer les mêmes vérifications localement :

```powershell
# Backend (depuis backend/)
ruff check . ; black --check . ; pytest -q

# Frontend (depuis frontend/)
npm run lint ; npm run format:check ; npm run build
```
