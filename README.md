# AI Meeting Assistant

Upload a meeting recording and get the transcript, a summary, the topics,
the decisions and the tasks (with owner and deadline). Works with Bulgarian
and English. Everything runs **locally**: no audio or text leaves the computer.

## How it works

```
audio file ─► Whisper (speech-to-text) ─► transcript ─► local LLM ─► summary, topics,
 (mp3/wav/m4a)                                           (Ollama)    decisions, tasks
```

1. The **frontend** (React) uploads the audio file.
2. The **backend** (FastAPI) checks it (type and size) and transcribes it with
   **Whisper small**.
3. The transcript is sent to a **local LLM** (qwen3:4b-instruct via Ollama),
   which returns structured JSON that is validated with Pydantic.
4. The frontend shows the transcript and the results.

## AI models and libraries

| Purpose | Model / library |
|---|---|
| Speech-to-text | [Whisper](https://github.com/openai/whisper) **small** via [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (CTranslate2, CPU, INT8) |
| Summary and task extraction | **qwen3:4b-instruct** via [Ollama](https://ollama.com), with JSON-schema structured output |
| Backend | FastAPI, Uvicorn, Pydantic, pydantic-settings, httpx |
| Frontend | React, TypeScript, Vite |
| Evaluation | jiwer (WER), matplotlib (charts) |

## Requirements

- **[Ollama](https://ollama.com/download)**
- **[Docker](https://docs.docker.com/get-docker/)**, or **Python 3.10+** and
  **Node.js 22** to run without Docker
- About **8 GB of free RAM** and **4 GB of disk space** for the two models

The models are downloaded **once**; after that the app works offline:

- **qwen3:4b-instruct** (~2.5 GB): downloaded with `ollama pull`
- **Whisper small** (~0.5 GB): downloaded automatically on the first
  transcription

## Quick start with Docker

1. Install Ollama, start it, and download the model:

   ```bash
   ollama pull qwen3:4b-instruct
   ```

2. From the repository root, start the app:

   ```bash
   docker compose up --build
   ```

3. Open **http://localhost:8080**.

Ollama stays on the host, so it can use the GPU; the containers reach it at
`host.docker.internal`. On **Linux**, Ollama only listens on localhost by
default: start it with `OLLAMA_HOST=0.0.0.0 ollama serve` so the container can
reach it. Stop the app with `docker compose down`.

## Setup without Docker (for development)

Run each part in its own terminal, starting from the repository root.

### 1. LLM (Ollama)

```bash
ollama pull qwen3:4b-instruct
```

Ollama must be running (the desktop app, or `ollama serve`). It listens on
`http://localhost:11434`.

### 2. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

The API runs on `http://127.0.0.1:8000`. Settings (Whisper model, LLM model,
temperature, …) are in `backend/.env`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** and upload a recording (mp3, wav or m4a, up to 20 MB).

### API endpoints

| Method | Endpoint | Does |
|---|---|---|
| GET | `/api/health` | health check |
| POST | `/api/upload` | validates an audio file |
| POST | `/api/transcribe` | audio file → transcript |
| POST | `/api/analyze` | transcript → summary, topics, decisions, tasks |

Interactive docs: http://127.0.0.1:8000/docs

## Evaluation

The `evaluation/` folder tests the system on **10 recordings** (5 meetings ×
Bulgarian/English). The success criteria are in
[`evaluation/TEST_PLAN.md`](evaluation/TEST_PLAN.md), and the error cases are
in [`evaluation/ERROR_ANALYSIS.md`](evaluation/ERROR_ANALYSIS.md).

| Script | Does | Output in `evaluation/results/` |
|---|---|---|
| `dataset.py` | checks that all 10 recordings exist | – |
| `benchmark.py` | transcribes every recording with Whisper | `whisper_small.csv`, `whisper_base.csv` |
| `compare_models.py` | speed of Whisper base vs small | `whisper_comparison.csv`, RTF chart |
| `evaluate_wer.py` | accuracy (WER) of Whisper base vs small | `whisper_wer_comparison.csv`, WER charts |
| `evaluate_summary.py` | runs the LLM on 3 transcript versions and scores it | `summaries/`, `summary_scores.csv` |

Run them from the repository root with the backend virtual environment:

```bash
pip install -r evaluation/requirements.txt
WHISPER_MODEL_SIZE=base PYTHONPATH=backend python evaluation/benchmark.py
WHISPER_MODEL_SIZE=small PYTHONPATH=backend python evaluation/benchmark.py
python evaluation/compare_models.py
python evaluation/evaluate_wer.py
PYTHONPATH=backend python evaluation/evaluate_summary.py
```

`evaluate_summary.py` saves every LLM answer, so a second run only re-scores
them. The 10 test recordings are in `evaluation/recordings/` (scripted,
fictional meetings recorded by the team), so every step can be re-run.

### Results in brief

| | Bulgarian | English |
|---|---|---|
| WER, Whisper small (base) | 33.5% (58.5%) | 10.6% (10.2%) |
| Task recall, Whisper small | 0.81 | 0.96 |
| Owner accuracy, Whisper small | 0.00 | 0.35 |
| Human rating (1–5), Whisper small | 2.8 | 3.4 |

The assistant finds tasks, topics and decisions well. Its main weakness is
**who** has to do a task: the transcript has no speaker names. See
[`evaluation/ERROR_ANALYSIS.md`](evaluation/ERROR_ANALYSIS.md).

## Project structure

```
backend/      FastAPI service: upload, transcription, LLM analysis
frontend/     React application
evaluation/   test data, evaluation scripts, results, test plan, error analysis
docs/         coursework documentation
docker-compose.yml   runs backend + frontend in Docker
```

## Limitations

- No speaker recognition (diarization), so task owners are often wrong or missing.
- Rare names are often misheard by Whisper, especially in Bulgarian.
- Runs on CPU: a 5-minute meeting takes roughly 0.5–1 minute to transcribe with
  Whisper small, plus the LLM step.
- A local 4B model is less accurate than large cloud models, but it is free and private.
