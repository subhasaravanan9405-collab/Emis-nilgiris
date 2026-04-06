from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseSettings
from supabase import Client, create_client


class Settings(BaseSettings):
    SUPABASE_URL: str
    SUPABASE_KEY: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    @property
    def api_key(self) -> str:
        if self.SUPABASE_SERVICE_ROLE_KEY:
            return self.SUPABASE_SERVICE_ROLE_KEY
        if self.SUPABASE_KEY:
            return self.SUPABASE_KEY
        raise ValueError("SUPABASE_KEY or SUPABASE_SERVICE_ROLE_KEY must be set")


settings = Settings()

app = FastAPI(
    title="Nilgiri Nurture Python Backend",
    description="Backend API for the Nilgiri Nurture frontend",
    version="0.1.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

supabase: Client = create_client(settings.SUPABASE_URL, settings.api_key)


def handle_response(response: Any) -> Any:
    if response.error:
        raise HTTPException(status_code=500, detail=str(response.error))
    return response.data if hasattr(response, "data") else response


@app.get("/health")
async def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.get("/api/schools")
async def get_schools() -> List[Dict[str, Any]]:
    response = supabase.table("schools").select("*").execute()
    return handle_response(response) or []


@app.get("/api/schools/{school_id}")
async def get_school_by_id(school_id: str) -> Dict[str, Any]:
    response = supabase.table("schools").select("*").eq("id", school_id).single().execute()
    data = handle_response(response)
    if not data:
        raise HTTPException(status_code=404, detail="School not found")
    return data


@app.get("/api/students")
async def get_students(block: Optional[str] = None, school_id: Optional[str] = None) -> List[Dict[str, Any]]:
    query = supabase.table("students").select("*")
    if block:
        query = query.eq("block", block)
    if school_id:
        query = query.eq("school_id", school_id)
    response = query.execute()
    return handle_response(response) or []


@app.get("/api/students/{student_id}")
async def get_student_by_id(student_id: str) -> Dict[str, Any]:
    response = supabase.table("students").select("*").eq("id", student_id).single().execute()
    data = handle_response(response)
    if not data:
        raise HTTPException(status_code=404, detail="Student not found")
    return data


@app.get("/api/interventions")
async def get_interventions() -> List[Dict[str, Any]]:
    response = supabase.table("interventions").select("*").execute()
    return handle_response(response) or []


@app.get("/api/interventions/student/{student_id}")
async def get_interventions_by_student(student_id: str) -> List[Dict[str, Any]]:
    response = supabase.table("interventions").select("*").eq("student_id", student_id).execute()
    return handle_response(response) or []


@app.get("/api/risk-predictions")
async def get_risk_predictions() -> List[Dict[str, Any]]:
    response = supabase.table("risk_predictions").select("*").execute()
    return handle_response(response) or []
