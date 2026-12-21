# SENTRIX AI — Deployment & Operations Guide

## 1. Environment Variables

### Backend (`backend/.env`)
- `SENTRIX_ENVIRONMENT=production`
- `SENTRIX_SECRET_KEY=<strong-random-hex-secret>` (required in production)
- `SENTRIX_DATABASE_URL=postgresql://user:pass@host:5432/sentrix` (or `sqlite:///./sentrix.db`)
- `SENTRIX_CORS_ORIGINS=https://app.sentrix.example`
- `VIRUSTOTAL_API_KEY=<optional-key>`
- `ABUSEIPDB_API_KEY=<optional-key>`
- `OLLAMA_BASE_URL=http://localhost:11434`
- `OLLAMA_MODEL=llama3.1:8b`

### Frontend (`frontend/.env.local`)
- `NEXT_PUBLIC_API_URL=https://api.sentrix.example`

## 2. Database & Backup
- SQLite backups: `sqlite3 backend/sentrix.db ".backup 'sentrix_backup.db'"`
- PostgreSQL backups: `pg_dump $SENTRIX_DATABASE_URL > sentrix_backup.sql`

## 3. Health Checks
- Backend: `GET /api/health` -> `{"status": "ok", "environment": "..."}`
- Providers: `GET /api/agents/providers/health` (authenticated)
