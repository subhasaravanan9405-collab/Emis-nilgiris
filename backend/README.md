# Python Backend

This backend is built with FastAPI and provides a simple API layer for the Nilgiri Nurture frontend.

## Setup

1. Create a virtual environment:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

2. Install dependencies:

   ```powershell
   pip install -r requirements.txt
   ```

3. Copy the example environment file:

   ```powershell
   copy .env.example .env
   ```

4. Set your Supabase values in `backend\.env`.

## Run locally

```powershell
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

## Available endpoints

- `GET /health`
- `GET /api/schools`
- `GET /api/schools/{school_id}`
- `GET /api/students`
- `GET /api/students/{student_id}`
- `GET /api/interventions`
- `GET /api/interventions/student/{student_id}`
- `GET /api/risk-predictions`
