# Aura Diffusion — Production Text-to-Image Generation Studio

A high-performance, asynchronous text-to-image application built with **FastAPI**, **Next.js 15 (App Router)**, **PostgreSQL 16**, **Redis 7**, **ARQ**, and **Hugging Face Diffusers**.

---

## 1. Architecture Overview

```mermaid
graph TD
    User["Web Browser / Next.js 15 Client"]
    API["FastAPI API Server (uvicorn)"]
    PG[("PostgreSQL 16 (Persistence)")]
    Redis[("Redis 7 (Queue, Cache, Rate Limit)")]
    Worker["ARQ Worker (GPU Process)"]
    Storage["Local Storage / S3 (/static/images)"]

    User -- "1. POST /api/v1/generations" --> API
    API -- "2. Check cache (seeded requests)" --> Redis
    API -- "3. Insert Job row (queued)" --> PG
    API -- "4. Enqueue Job ID" --> Redis
    API -- "5. Return 202 Accepted {id}" --> User

    Worker -- "6. Pop Job ID (max_jobs=1)" --> Redis
    Worker -- "7. Mark status: running" --> PG
    Worker -- "8. Run Diffusers / Mock pipeline" --> Worker
    Worker -- "9. Save images & get URLs" --> Storage
    Worker -- "10. Mark status: done / failed & populate cache" --> PG

    User -- "11. Poll GET /api/v1/generations/{id} (1s)" --> API
    API -- "12. Read Job state" --> PG
```

### Architectural Principles
- **Separation of Concerns:** The API process **never** loads heavy ML weights into memory. Only the dedicated ARQ worker loads the model on startup.
- **Independent Scalability:** API instances and GPU workers scale independently (`docker compose up --scale worker=3`).
- **GPU Safety:** ARQ worker runs with `max_jobs = 1` to strictly eliminate GPU Out-Of-Memory (OOM) concurrency collisions.
- **Deterministic Caching:** Only requests with an explicit `seed` parameter are cached in Redis. Unseeded requests are always re-evaluated.
- **Fixed-Window Rate Limiting:** Enforces client IP throttling via Redis (`INCR` + `EXPIRE`), responding with `429 Too Many Requests` and a standard `Retry-After` header.
- **Graceful Error Recovery:** Unhandled inference exceptions or GPU failures update the job database record to `failed` and log full stack traces without ever crashing the worker daemon.

---

## 2. Quickstart with Docker Compose

Ensure Docker and Docker Compose are installed.

```bash
# 1. Clone or navigate into the repository
cd GenAi

# 2. Copy environment templates
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Build and launch all services (PostgreSQL, Redis, Migrate, API, Worker, Frontend)
docker compose up --build
```

Access the services:
- **Frontend Studio:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Documentation:** [http://localhost:8000/docs](http://localhost:8000/docs)

Signup uses Google Identity Services. Create a Google OAuth web client, add the frontend origin (for example, `http://localhost:3000` for local development) to its authorized JavaScript origins, and set `GOOGLE_CLIENT_ID` in the backend environment. Add the deployed frontend origin to the same client for production. Existing password accounts can still sign in. Admins can assign roles and tiers after a user signs up with Google.
- **Health Check:** [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

---

## 3. Scaling Workers

ARQ workers can be scaled horizontally across multiple GPUs or CPU workers:

```bash
docker compose up --scale worker=3
```

Each worker operates independently, polling the centralized Redis queue with `max_jobs = 1`.

---

## 4. Local Development (Without Docker)

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 16 & Redis 7 running locally (or via Docker: `docker run -p 5432:5432 ...`, `docker run -p 6379:6379 ...`)

### Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Terminal 1: Run the API Server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2: Run the ARQ Worker Process
arq app.worker.settings.WorkerSettings
```

On a fresh installation, provision the first administrator from an authorized backend shell after applying the migrations:

```bash
python -m app.provision_admin --email owner@example.com
```

The command prompts for a password. Public signup always creates a Creator account. Existing administrators can provision more users in the admin console.

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run Next.js 15 dev server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## 5. Enabling Mock vs. Real Diffusers

Toggle the ML backend by configuring `GENERATOR_BACKEND` in `.env`:

```env
# Fast, CPU-friendly mock generator (renders synthetic colored image with prompt text)
GENERATOR_BACKEND=mock

# Real Hugging Face Diffusers pipeline with PyTorch (CUDA / MPS / CPU)
GENERATOR_BACKEND=diffusers
MODEL_ID=stabilityai/sdxl-turbo
DEVICE=auto
```

When `GENERATOR_BACKEND=mock`, no PyTorch or GPU hardware is required, allowing the entire stack to be developed and verified on lightweight environments.

---

## 6. How to Add a New Model

1. **Implement `ImageGenerator`:** Create a new generator in `backend/app/ml/` extending `ImageGenerator`:
   ```python
   # backend/app/ml/flux_generator.py
   from PIL import Image
   from app.ml.base import ImageGenerator
   from app.schemas import GenerationRequest

   class FluxGenerator(ImageGenerator):
       def load(self) -> None:
           # Load weights into memory
           ...

       def generate(self, request: GenerationRequest) -> list[Image.Image]:
           # Run inference and return PIL images
           ...
   ```

2. **Register in Factory:** In `backend/app/ml/factory.py`, map your backend identifier:
   ```python
   from app.ml.flux_generator import FluxGenerator

   def build_generator(settings: Settings) -> ImageGenerator:
       if settings.GENERATOR_BACKEND == "flux":
           return FluxGenerator()
       # ...
   ```

3. **Configure Environment:** Set `GENERATOR_BACKEND=flux` in `.env`. The worker lifecycle, repository, storage, and API automatically handle the new model without further code changes.

---

## 7. Running Tests

The test suite covers schema validation, job lifecycles, failure trapping, worker idempotency, rate limiting, and cache verification using `pytest`, `fakeredis`, and SQLite in-memory async engine:

```bash
cd backend
python -m pytest -v
```
