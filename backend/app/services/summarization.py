import httpx


async def summarize_transcript(transcript: str) -> str:
    if not transcript.strip():
        raise ValueError("Transcript cannot be empty.")

    payload = {
        "model": "qwen3:4b-instruct",
        "messages": [
            {
                "role": "system",
                "content": "You are a meeting assistant. Summarize accurately and do not invent information.",
            },
            {
                "role": "user",
                "content": transcript,
            },
        ],
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            "http://localhost:11434/api/chat",
            json=payload,
        )

        response.raise_for_status()

        result = response.json()
        summary = result["message"]["content"]

        return summary
