import os
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from app.schemas import Features
from app.predictor import Predictor


def internal_key(x_internal_key: Annotated[str | None, Header()] = None):
    if not x_internal_key or not secrets.compare_digest(x_internal_key.encode(), app.state.key.encode()):
        raise HTTPException(401, "Internal authentication required")


@asynccontextmanager
async def lifespan(application):
    load_dotenv()
    application.state.key = os.environ["ML_INTERNAL_KEY"]
    if len(application.state.key) < 16:
        raise ValueError("Configure ML_INTERNAL_KEY before startup")
    folder = Path(os.getenv("MODEL_DIR", "models")) / os.getenv("MODEL_VERSION", "rf-1.0.0")
    application.state.predictor = Predictor(folder)
    yield


app = FastAPI(lifespan=lifespan, dependencies=[Depends(internal_key)], docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/health")
def health():
    return {"status": "ok", "model_version": app.state.predictor.metadata["model_version"]}


@app.get("/model/info")
def info():
    return app.state.predictor.metadata


@app.post("/predict")
def predict(features: Features):
    return app.state.predictor.predict(features)
