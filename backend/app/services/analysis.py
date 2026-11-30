import httpx

from app.schemas.analysis import AudioAnalysisResponse


async def analyze_transcript(transcript: str) -> AudioAnalysisResponse:
    payload = {
        "model": "qwen3:4b-instruct",
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are an AI audio transcription analysis assistant. "
                    "The recording may be a lecture, interview, meeting, or voice note. "
                    "Provide an accurate, concise summary and identify key topics. "
                    "Extract only tasks explicitly mentioned in the transcript. "
                    "If there are no tasks, return an empty list. "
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
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            "http://localhost:11434/api/chat",
            json=payload,
        )
        response.raise_for_status()

        content = response.json()["message"]["content"]

        return AudioAnalysisResponse.model_validate_json(content)
