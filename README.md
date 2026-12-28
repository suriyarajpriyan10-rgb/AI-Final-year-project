# AI Final Year Project Selector

- **Project ID:** AI-PR-001
- **Internship Organization:** Data Alcott Systems
- **Student Name:** Suriya Priyan
- **Student Code:** DAS017656

## Overview

An intelligent, explainable web application that recommends final-year academic projects to college students using Natural Language Processing (NLP), Content-Based Filtering, smoothed TF-IDF Vectorization, and Cosine Similarity. It runs completely with zero paid APIs, zero external AI dependencies, and JSON file persistence.

## Core Modules

1. **Project Database (`data/projects.json`)** — 105 realistic, unique final-year project entries spanning 15 academic domains (7 projects each).
2. **Student Profiling (`data/students.json`)** — Registration, login, and profile updates with salted `scrypt` password hashing and input validation.
3. **NLP Processing (`server/nlpProcessor.ts`)** — Lowercasing, compound technical phrase preservation, punctuation stripping, tokenization, stop-word removal, stemming, and deduplication.
4. **Content-Based Recommendation Engine (`server/recommendationEngine.ts`)** — Multi-field smoothed TF-IDF vectorization and Cosine Similarity weighted as:
   - Description & Interests: **30%**
   - Technical Skills: **25%**
   - Domain Matching: **20%**
   - Technology Matching: **15%**
   - Career Goal Matching: **10%**
5. **Dynamic Explanations** — Every recommended project displays matched skills, matched technologies, domain alignment, skills to learn next, and a generated summary strictly derived from real feature overlap.
6. **Advanced Filtering** — Combine domain, difficulty, technology, programming language, duration, minimum similarity score, keyword search, and Top-N limits.
7. **Project Comparison** — Compare up to 3 candidate projects side by side.
8. **Trend Analysis Dashboard** — Live charts for domain, difficulty, duration, and popular technologies, plus a clearly labeled illustrative synthetic multi-year interest trend.
9. **CSV & PDF Exports** — Downloadable CSV spreadsheets and formatted PDF reports built with `jsPDF`.
10. **Admin Console** — Protected by `ADMIN_PASSCODE` or a one-time first-run setup/claim flow. Supports adding, editing, and deleting project records and viewing registered students and recommendation history.

## Commands

```bash
# Install dependencies
npm install

# Run automated engine & dataset tests
npx tsx tests/verifyEngine.ts

# Start development server (Express + Vite on port 3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## API Endpoints

- `POST /api/register` — Register a student profile
- `POST /api/login` — Authenticate and receive a Bearer token
- `POST /api/logout` — End session
- `GET /api/profile` / `PUT /api/profile` — View and update student profile
- `POST /api/profile/select-project` — Mark a project as already chosen (excludes it from recommendations)
- `GET /api/projects` — List, search, and filter all projects
- `GET /api/projects/:projectId` — Fetch project details and live match breakdown
- `GET /api/recommendations` — Get ranked, filtered recommendations
- `POST /api/recommendations/generate` — Compute and log a recommendation snapshot
- `POST /api/projects/compare` — Compare up to 3 projects
- `GET /api/analytics` — Retrieve live dataset distributions and sample trend series
- `GET /api/export/csv` — Download recommendations CSV
- `GET /api/export/pdf` — Retrieve structured report payload for PDF export
- `GET /api/admin/status`, `POST /api/admin/setup`, `POST /api/admin/login`
- `GET /api/admin/overview`, `POST /api/admin/projects`, `PUT /api/admin/projects/:projectId`, `DELETE /api/admin/projects/:projectId`
