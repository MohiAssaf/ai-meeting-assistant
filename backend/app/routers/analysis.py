import httpx
from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.schemas.analysis import AudioAnalysisResponse
from app.schemas.summarization import SummarizationRequest
from app.services.analysis import analyze_transcript


router = APIRouter(tags=["Audio Analysis"])


@router.post("/analyze", response_model=AudioAnalysisResponse)
async def analyze_audio(
    request: SummarizationRequest,
) -> AudioAnalysisResponse:
    try:
        return await analyze_transcript(request.transcript)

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

    except ValidationError as exc:
        raise HTTPException(
            status_code=502,
            detail="LLM returned an invalid response format.",
        ) from exc
