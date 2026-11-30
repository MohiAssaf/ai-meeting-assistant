from pydantic import BaseModel, Field, field_validator


class SummarizationRequest(BaseModel):
    transcript: str = Field(min_length=1)

    @field_validator("transcript")
    @classmethod
    def validate_transcript(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Transcript cannot be empty")

        return value



class SummarizationResponse(BaseModel):
    summary: str
