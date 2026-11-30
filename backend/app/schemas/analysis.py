from pydantic import BaseModel


class AudioAnalysisResponse(BaseModel):
    summary: str
    topics: list[str]
    tasks: list[str]
