---
name: python-fastapi
description: Python 3.12 + FastAPI 0.163 + Pydantic v2: routing, Annotated Depends, lifespan, JWT, settings, uvicorn, testing. Use for FastAPI services and Python APIs.
compatibility: coding-agent
---

# Python 3.12 + FastAPI 0.163 + Pydantic v2

Latest stable as of 2026-11: **FastAPI 0.163.2**, **Pydantic 2.14.3** (+ `pydantic-settings` 2.x), **Python 3.12/3.13**, `uvicorn` + `httpx`. FastAPI 0.128+ requires Pydantic v2 only (no `pydantic.v1`).

## Quick patterns

App with `lifespan` + `Annotated` Depends:

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from typing import Annotated
from pydantic import BaseModel, Field

@asynccontextmanager
async def lifespan(app: FastAPI):
    # startup: init pool
    yield
    # shutdown: close pool

app = FastAPI(lifespan=lifespan)

class ItemIn(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    price: float = Field(ge=0)

class ItemOut(ItemIn):
    id: int

def get_db(): ...
DbDep = Annotated[Session, Depends(get_db)]
CurrentUserDep = Annotated[User, Depends(current_user)]

@app.post("/items", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
async def create_item(payload: ItemIn, db: DbDep, user: CurrentUserDep) -> ItemOut:
    item = await service.create(db, payload, user.id)
    return item
```

JWT auth dependency:

```python
from fastapi.security import OAuth2PasswordBearer
import jwt
oauth2 = OAuth2PasswordBearer(tokenUrl="/token")
async def current_user(token: Annotated[str, Depends(oauth2)]) -> User:
    payload = jwt.decode(token, SECRET, algorithms=["HS256"], audience="api")
    ...
```

Settings (pydantic-settings 2.x):

```python
from pydantic_settings import BaseSettings, SettingsConfigDict
class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")
    db_host: str
    db_port: int = 5432
    secret_key: str

settings = Settings()
```

Testing:

```python
from fastapi.testclient import TestClient
from httpx import AsyncClient, ASGITransport
client = TestClient(app)
# async:
async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
    r = await ac.get("/items")
```

## Pitfalls

- Pydantic v2: `BaseSettings` moved to `pydantic-settings`; `class Config` → `model_config = SettingsConfigDict(...)`; `orm_mode` → `from_attributes=True`.
- `async def` handlers calling sync DB block the loop: use `async` driver or `def` handler; don't mix.
- Per-request DB session via `Depends(get_db)` with `yield` + close; never share global session.
- `lifespan` replaces `@app.on_event("startup")` (removed).
- Validate at boundaries with `Annotated` + `Field`; never trust raw `dict`.
- Store secrets via `Settings`, never in code; rotate JWT keys; set `audience`/`exp`.
- Run `pytest` + `httpx`, `ruff`/`mypy --strict`, `pip audit` before PR.
