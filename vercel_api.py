"""Expose the planner at the path forwarded by Vercel Services."""
from fastapi import FastAPI

from backend.main import app as planner

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/planner-api", planner)
