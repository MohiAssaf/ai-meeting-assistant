from pydantic import BaseModel, Field, field_validator


class AudioAnalysisRequest(BaseModel):
    transcript: str = Field(min_length=1)

    @field_validator("transcript")
    @classmethod
    def validate_transcript(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Transcript cannot be empty")
        return value


class Task(BaseModel):
    description: str = Field(description="What needs to be done.")
    owner: str | None = Field(
        description="Person responsible, only if named in the transcript. Otherwise null."
    )
    deadline: str | None = Field(
        description="Deadline exactly as said in the transcript. Otherwise null."
    )


class AudioAnalysisResponse(BaseModel):
    summary: str
    topics: list[str]
    decisions: list[str] = Field(description="Decisions the participants agreed on.")
    tasks: list[Task]
