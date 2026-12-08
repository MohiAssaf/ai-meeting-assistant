import csv
import re
import unicodedata
from pathlib import Path

import jiwer
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter

from compare_models import load_results

REFERENCE_DIR = Path(__file__).resolve().parent / "references"
RESULT_DIR = Path(__file__).resolve().parent / "results"


def normalize_text(text: str) -> str:

    text = text.casefold()

    text = re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", text)

    text = "".join(
        " " if unicodedata.category(char).startswith("P") else char for char in text
    )

    return " ".join(text.split())


def load_reference(reference_name: str) -> str:
    path = REFERENCE_DIR / f"{reference_name}.txt"
    return path.read_text(encoding="utf-8")


def calculate_wer(reference: str, prediction: str) -> float:
    normalized_reference = normalize_text(reference)
    normalized_prediction = normalize_text(prediction)

    error_rate = jiwer.wer(normalized_reference, normalized_prediction)

    return error_rate


def calculate_corpus_wer(samples: list[tuple[str, str]]) -> float:
    total_errors = 0
    total_words = 0

    for reference, prediction in samples:
        normalized_ref = normalize_text(reference)
        normalize_pred = normalize_text(prediction)

        result = jiwer.process_words(normalized_ref, normalize_pred)

        total_words += result.hits + result.substitutions + result.deletions
        total_errors += result.substitutions + result.deletions + result.insertions

    return total_errors / total_words


if __name__ == "__main__":
    base_results = load_results("base")
    small_results = load_results("small")

    print(f"{'Recording':<15} {'Base WER':<12} {'Small WER':<12} {'Improvement (pp)'}")

    comparison_rows = []
    samples_by_language = {
        "bg": {"base": [], "small": []},
        "en": {"base": [], "small": []},
    }

    for recording_name in sorted(base_results):
        base_prediction_text = base_results[recording_name]["transcript"]
        small_prediction_text = small_results[recording_name]["transcript"]
        reference_txt = load_reference(Path(recording_name).stem)

        base_wer_error = calculate_wer(reference_txt, base_prediction_text)
        small_wer_error = calculate_wer(reference_txt, small_prediction_text)

        improvement = (base_wer_error - small_wer_error) * 100

        print(
            f"{recording_name:<15} "
            f"{base_wer_error:<12.2%} "
            f"{small_wer_error:<12.2%} "
            f"{improvement:+.2f} pp"
        )

        language = base_results[recording_name]["expected_language"]

        comparison_rows.append(
            [
                recording_name,
                language,
                base_wer_error,
                small_wer_error,
                improvement,
            ]
        )

        samples_by_language[language]["base"].append(
            (reference_txt, base_prediction_text)
        )

        samples_by_language[language]["small"].append(
            (reference_txt, small_prediction_text)
        )

    corpus_rows = []
    print("\nCorpus WER by language:")

    for language, models in samples_by_language.items():
        base_corpus_wer = calculate_corpus_wer(models["base"])
        small_corpus_wer = calculate_corpus_wer(models["small"])

        print(
            f"{language.upper()}: "
            f"Base = {base_corpus_wer:.2%}, "
            f"Small = {small_corpus_wer:.2%}"
        )
        corpus_rows.append((language.upper(), base_corpus_wer, small_corpus_wer))

    output_path = RESULT_DIR / "whisper_wer_comparison.csv"

    with output_path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)

        writer.writerow(
            [
                "recording",
                "language",
                "base_wer",
                "small_wer",
                "improvement_pp",
            ]
        )

        writer.writerows(comparison_rows)

    print(f"\nComparison saved to: {output_path}")

    labels = [row[0].removesuffix(".m4a") for row in comparison_rows]
    base_wer = [row[2] for row in comparison_rows]
    small_wer = [row[3] for row in comparison_rows]

    x = range(len(labels))
    width = 0.38

    fig, ax = plt.subplots(figsize=(12, 5))

    ax.bar(
        [i - width / 2 for i in x],
        base_wer,
        width,
        label="Whisper Base",
    )

    ax.bar(
        [i + width / 2 for i in x],
        small_wer,
        width,
        label="Whisper Small",
    )

    ax.set_xticks(list(x), labels, rotation=45, ha="right")
    ax.set_ylabel("Word Error Rate (WER)")
    ax.yaxis.set_major_formatter(PercentFormatter(1.0))
    ax.set_title("Whisper Base vs Small — WER")
    ax.legend()

    fig.tight_layout()

    graph_path = RESULT_DIR / "whisper_wer_comparison_by_recording.png"
    fig.savefig(graph_path, dpi=180)
    plt.close(fig)

    print(f"WER by recording saved to: {graph_path}")

    labels_corpus_wer = [row[0] for row in corpus_rows]
    base_corpus_wer = [row[1] for row in corpus_rows]
    small_corpus_wer = [row[2] for row in corpus_rows]

    x = range(len(labels_corpus_wer))
    width = 0.38

    fig, ax = plt.subplots(figsize=(12, 5))

    ax.bar(
        [i - width / 2 for i in x],
        base_corpus_wer,
        width,
        label="Whisper Base",
    )

    ax.bar(
        [i + width / 2 for i in x],
        small_corpus_wer,
        width,
        label="Whisper Small",
    )

    ax.set_xticks(list(x), labels_corpus_wer, rotation=45, ha="right")
    ax.set_ylabel("Word Error Rate (WER)")
    ax.yaxis.set_major_formatter(PercentFormatter(1.0))
    ax.set_title("Whisper Base vs Small — Corpus WER by Language")
    ax.legend()

    fig.tight_layout()

    graph_path = RESULT_DIR / "whisper_wer_comparison_by_corpus.png"
    fig.savefig(graph_path, dpi=180)
    plt.close(fig)

    print(f"WER by corpus saved to: {graph_path}")
