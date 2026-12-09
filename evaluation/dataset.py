import re
from dataclasses import dataclass
from pathlib import Path

RECORDINGS_DIR = Path(__file__).resolve().parent / "recordings"

@dataclass(frozen=True)
class Recording:
    scenario_id: str
    language: str
    path: Path


def parse_recording(path: Path) -> Recording:
    match = re.fullmatch(r"(T\d{2})-(BG|EN)", path.stem)

    if not match:
        raise ValueError(f"Unexpected recording filename: {path.name}")

    return Recording(
        scenario_id=match.group(1),
        language=match.group(2).lower(),
        path=path
    )

def validate_dataset() -> list[Recording]:
    recordings = [
        parse_recording(path)
        for path in discover_recordings()
    ]

    expected = {
        (f"T{i:02d}", lang)
        for i in range(1, 6)
        for lang in ("bg", "en")
    }

    actual = {
        (recording.scenario_id, recording.language)
        for recording in recordings
    }

    missing = expected - actual
    unexpected = actual - expected

    if missing or unexpected or len(recordings) != len(actual):
        raise ValueError(
            f"Invalid dataset: missing={sorted(missing)}, "
            f"unexpected={sorted(unexpected)}, "
            f"duplicate identifiers={len(recordings) != len(actual)}"
        )

    return recordings

def discover_recordings() -> list[Path]:
    if not RECORDINGS_DIR.is_dir():
        raise FileNotFoundError("Recording dir not found")

    recordings = sorted(RECORDINGS_DIR.glob("*.m4a"))

    if not recordings:
        raise ValueError("No audio recordings found")

    return recordings

if __name__ == "__main__":
    recordings = validate_dataset()
    print(f"Dataset valid: {len(recordings)} recordings")

