<div align="center">

# Сеанс

**A tracker for films, series and anime with a social side**

![Python](https://img.shields.io/badge/Python_3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_7-FF4438?style=for-the-badge&logo=redis&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

## ✨ Features

- 📚 Library with statuses, ratings and episode progress
- 🔎 Catalog from TMDB with search and filters
- 📅 Release calendar and notifications
- ✍️ Reviews, likes and comments
- 👥 Profiles, followers and an activity feed

## 🛠 Stack

| | |
| --- | --- |
| **Backend** | FastAPI, SQLAlchemy, Alembic, APScheduler |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Zod |
| **Storage** | PostgreSQL, Redis |
| **Tooling** | Docker Compose, uv, Ruff, ESLint, Prettier |

## 🚀 Quick start

```bash
cd backend
cp .env.example .env   # set TMDB_READ_API_KEY and JWT_SECRET
docker compose up -d --build
```

```bash
cd frontend
npm ci
npm run dev
```

The site opens at http://localhost:5173, the API docs at http://localhost:8000/docs.

---

<div align="center">
<sub>This product uses the TMDB API but is not endorsed or certified by TMDB.</sub>
</div>
