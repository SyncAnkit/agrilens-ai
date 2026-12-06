# AgriLens AI — Explainable Plant Disease Diagnostics & Advisory Platform

![CI](https://github.com/BaseAnkit/agrilens-ai/actions/workflows/ci.yml/badge.svg)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**Live Demo:** https://agrilens-ai.vercel.app  
**API Docs:** https://agrilens-ai-x9sl.onrender.com

**API Health Check:** https://agrilens-ai-x9sl.onrender.com/health

**AgriLens AI** is a full-stack, explainable computer vision and generative AI platform that diagnoses 38 plant diseases from leaf photographs, highlights affected regions with visual saliency heatmaps, fuses real-time local weather (temperature, rainfall, and humidity) with verified agricultural RAG guidelines, and streams bilingual (**English / Hindi**) treatment plans with voice playback.

---

## Key Features

- **38-Class Leaf Disease Diagnosis**: Supports MobileNetV2 (Keras `.h5` / ONNX) with Top-3 predictions, inference latency telemetry (`ms`), and a configurable confidence threshold to flag non-leaf or blurry photos.
- **Visual Explainability (Heatmap Overlay)**: Generates a Grad-CAM / lesion saliency heatmap overlay so users can inspect *why* the model made its diagnosis.
- **RAG-Grounded + Weather-Aware AI Advisor**: Retrieves verified agricultural guidelines (`backend/data/guidelines.json`) and combines them with live 48-hour Open-Meteo weather forecasts (temperature, humidity, rainfall, and fungal risk) to stream safe, weather-adjusted treatment plans.
- **Bilingual & Voice-Accessible UX**: Full **English / Hindi** toggle, client-side image compression, live camera capture, GPS auto-detect, Web Speech API voice playback, and persistent **Scan History** (`localStorage`).
- **Production-Ready Engineering**: Strict FastAPI file/MIME validation, Pydantic v2 schemas, `pytest` test suite, Docker & Docker Compose, and GitHub Actions CI.

---

## Architecture

```mermaid
flowchart LR
    A[React + Vite PWA] -->|Compressed Leaf Image + GPS| B[FastAPI /api/v1/predict]
    B --> C[Inference Engine + Heatmap]
    B --> D[Open-Meteo Weather API]
    B --> E[RAG Knowledge Base]
    C & D & E --> F[Gemini Streaming Advisor]
    F -->|NDJSON Stream| A
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11, FastAPI, Pydantic v2, Pillow, NumPy, TensorFlow/ONNX (optional), HTTPX |
| **AI & Data** | MobileNetV2 (38 PlantVillage classes), Grad-CAM / Saliency Heatmap, RAG Knowledge Base, Gemini 2.5 Flash |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Web Speech API |
| **DevOps & Testing** | Pytest, Docker, Docker Compose, GitHub Actions CI |

---

## Quick Start (Local)

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
copy ..\.env.example .env   # Add GEMINI_API_KEY (optional)
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run Tests
```bash
cd backend
pytest -v
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health & active model mode |
| `GET` | `/api/v1/categories` | List all 38 supported crop-disease classes |
| `POST` | `/api/v1/predict` | Upload leaf image + GPS + farm size; streams NDJSON (`init` + `chunk` events) |

---

## Deploying Your Trained Model
Place your trained `plant_disease_detection.h5` (or `.onnx`) file inside `backend/data/` and set `MODEL_PATH` in `.env`. If no model weights file is present, AgriLens AI runs in transparent `heuristic_demo` mode so the entire pipeline, heatmap, weather fusion, and RAG advisor remain testable out of the box.
