import asyncio
import csv
import json
import re
from pathlib import Path
from statistics import mean

from app.services.analysis import analyze_transcript
from compare_models import load_results
from dataset import Recording, validate_dataset
from evaluate_wer import load_reference

EVALUATION_DIR = Path(__file__).resolve().parent
EXPECTED_DIR = EVALUATION_DIR / "references" / "expected"
RESULT_DIR = EVALUATION_DIR / "results"
SUMMARY_DIR = RESULT_DIR / "summaries"
SOURCES = ["reference", "small", "base"]
SCORES_CSV = RESULT_DIR / "summary_scores.csv"

NO_OWNER = {"unknown", "null", "не указан", "to be assigned"}
OWNER_ALIASES = {"йони": "yoni", "юлиан": "yulian"}


def get_transcript(recording: Recording, source: str, whisper_results: dict) -> str:
    if source == "reference":
        return load_reference(recording.path.stem)
    return whisper_results[source][recording.path.name]["transcript"]


def summarize(recording: Recording, source: str, whisper_results: dict) -> None:
    output_path = SUMMARY_DIR / source / f"{recording.path.stem}.json"
    if output_path.exists():
        return

    text = get_transcript(recording, source, whisper_results)
    result = asyncio.run(analyze_transcript(text))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(result.model_dump_json(indent=2), encoding="utf-8")
    print(f"Saved {source}/{recording.path.stem}")


def deadline_day(text: str | None) -> int | None:
    if not text:
        return None

    match = re.search(r"\d{4}-\d{2}-(\d{2})", text)
    if match:
        return int(match.group(1))

    match = re.search(r"\d+", text)
    if match:
        return int(match.group())

    return None


def normalize_owner(name: str | None) -> str | None:
    if not name:
        return None

    name = name.strip().lower()
    if name in NO_OWNER:
        return None

    return OWNER_ALIASES.get(name, name)


def match_tasks(expected: list[dict], predicted: list[dict]) -> list[tuple[dict, dict]]:
    used = set()
    pairs = []

    for expected_task in expected:
        for i, predicted_task in enumerate(predicted):
            if i in used:
                continue

            if deadline_day(predicted_task["deadline"]) == expected_task["deadline_day"]:
                pairs.append((expected_task, predicted_task))
                used.add(i)
                break

    return pairs


def number_recall(key_numbers: list[int], predicted: dict) -> float:
    text = json.dumps(predicted, ensure_ascii=False)
    text = re.sub(r"(?<=\d)[,. ](?=\d{3}\b)", "", text)

    found = {int(n) for n in re.findall(r"\d+", text)}
    hits = len(set(key_numbers) & found)

    return hits / len(key_numbers) if key_numbers else 0.0


def score_tasks(recording: Recording, source: str) -> dict:
    predicted_path = SUMMARY_DIR / source / f"{recording.path.stem}.json"
    expected_path = EXPECTED_DIR / f"{recording.scenario_id}.json"

    predicted = json.loads(predicted_path.read_text(encoding="utf-8"))
    expected = json.loads(expected_path.read_text(encoding="utf-8"))

    pairs = match_tasks(expected["tasks"], predicted["tasks"])
    correct_owners = sum(
        normalize_owner(exp["owner"]) == normalize_owner(pred["owner"])
        for exp, pred in pairs
    )

    n_predicted = len(predicted["tasks"])
    n_expected = len(expected["tasks"])

    return {
        "recording": recording.path.stem,
        "language": recording.language,
        "source": source,
        "precision": len(pairs) / n_predicted if n_predicted else 0.0,
        "recall": len(pairs) / n_expected if n_expected else 0.0,
        "owner_accuracy": correct_owners / len(pairs) if pairs else 0.0,
        "number_recall": number_recall(expected["key_numbers"], predicted),
    }


if __name__ == "__main__":
    recordings = validate_dataset()
    whisper_results = {"small": load_results("small"), "base": load_results("base")}

    for recording in recordings:
        for source in SOURCES:
            summarize(recording, source, whisper_results)

    rows = [
        score_tasks(recording, source)
        for recording in recordings
        for source in SOURCES
    ]

    with SCORES_CSV.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    print(f"{'Source':<11}{'Lang':<6}{'Precision':<11}{'Recall':<8}{'Owner':<7}Numbers")

    for source in SOURCES:
        for language in ("bg", "en"):
            group = [row for row in rows if row["source"] == source and row["language"] == language]

            mean_precision = mean(row["precision"] for row in group)
            mean_recall = mean(row["recall"] for row in group)
            mean_owner_accuracy = mean(row["owner_accuracy"] for row in group)
            mean_number_recall = mean(row["number_recall"] for row in group)

            print(f"{source:<11}{language:<6}{mean_precision:<11.2f}{mean_recall:<8.2f}{mean_owner_accuracy:<7.2f}{mean_number_recall:.2f}")
