"""FastAPI app (Person C). Mounts every module's router. Run from the repo root:

    uvicorn backend.main:app --reload
"""
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.core.routes import router as core_router
from backend.reminders.routes import router as reminders_router

load_dotenv()

app = FastAPI(title="Semester Assignment Planner API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # add the Vercel URL when deployed
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(core_router)
app.include_router(reminders_router)


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {"status": "ok"}
