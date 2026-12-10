import csv

from paths import REFERENCE_DIR, RESULT_DIR


def load_results(model_name: str) -> dict[str, dict]:
    path = RESULT_DIR / f"whisper_{model_name}.csv"

    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)

        return {row["recording"]: row for row in reader}


def load_reference(reference_name: str) -> str:
    path = REFERENCE_DIR / f"{reference_name}.txt"
    return path.read_text(encoding="utf-8")
