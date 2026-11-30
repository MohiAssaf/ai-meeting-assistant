import httpx
from fastapi import APIRouter, HTTPException

from app.schemas.summarization import (
    SummarizationRequest,
    SummarizationResponse,
)
from app.services.summarization import summarize_transcript


router = APIRouter(tags=["Summarization"])


@router.post("/summarize", response_model=SummarizationResponse)
async def summarize_meeting(
    request: SummarizationRequest,
) -> SummarizationResponse:
    try:
        summary = await summarize_transcript(request.transcript)

        return SummarizationResponse(summary=summary)

    except httpx.ConnectError as exc:
        raise HTTPException(
            status_code=503,
            detail="LLM service is unavailable.",
        ) from exc
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=504,
            detail="LLM service timed out.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail="LLM service returned an error.",
        ) from exc
