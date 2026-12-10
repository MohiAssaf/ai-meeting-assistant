from pathlib import Path

EVALUATION_DIR = Path(__file__).resolve().parent

RECORDINGS_DIR = EVALUATION_DIR / "recordings"
REFERENCE_DIR = EVALUATION_DIR / "references"
EXPECTED_DIR = REFERENCE_DIR / "expected"

RESULT_DIR = EVALUATION_DIR / "results"
SUMMARY_DIR = RESULT_DIR / "summaries"
