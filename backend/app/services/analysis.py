import httpx

from app.core.config import (
    LLM_MODEL,
    LLM_SEED,
    LLM_TEMPERATURE,
    LLM_TIMEOUT_SECONDS,
    OLLAMA_URL,
)
from app.schemas.analysis import AudioAnalysisResponse


async def analyze_transcript(transcript: str) -> AudioAnalysisResponse:
    payload = {
        "model": LLM_MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are an AI audio transcription analysis assistant. "
                    "The recording may be a lecture, interview, meeting, or voice note. "
                    "Provide an accurate, concise summary and identify key topics. "
                    "Extract only tasks explicitly mentioned in the transcript. "
                    "For each task, set the owner and deadline only if they are stated; otherwise use null. "
                    "Also list the decisions the participants agreed on. "
                    "If there are no tasks or decisions, return an empty list. "
                    "Do not invent information. "
                    "Use the same language as the transcript."
                ),
            },
            {
                "role": "user",
                "content": transcript,
            },
        ],
        "format": AudioAnalysisResponse.model_json_schema(),
        "stream": False,
        "options": {
            "temperature": LLM_TEMPERATURE,
            "seed": LLM_SEED,
        },
    }

    async with httpx.AsyncClient(timeout=LLM_TIMEOUT_SECONDS) as client:
        response = await client.post(
            f"{OLLAMA_URL.rstrip('/')}/api/chat",
            json=payload,
        )
        response.raise_for_status()

        content = response.json()["message"]["content"]

        return AudioAnalysisResponse.model_validate_json(content)
