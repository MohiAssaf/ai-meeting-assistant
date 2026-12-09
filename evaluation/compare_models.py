import csv
from pathlib import Path
from statistics import median

import matplotlib.pyplot as plt

RESULT_DIR = Path(__file__).resolve().parent / "results"


def load_results(model_name: str) -> dict[str, dict]:
    path = RESULT_DIR / f"whisper_{model_name}.csv"

    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)

        return {row["recording"]: row for row in reader}


if __name__ == "__main__":
    base_results = load_results("base")
    small_results = load_results("small")

    if base_results.keys() != small_results.keys():
        raise ValueError("The models evaluated on different recordings")

    print(f"Matched recordings: {len(base_results)}")
    print("Both model results are ready for comparison.")

    print("\nModel performance comparison:")
    print(f"{'Recording':<15} {'Base (s)':<12} {'Small (s)':<12} {'Slowdown'}")

    comparison_rows = []
    slowdowns_by_language: dict[str, list[float]] = {
        "bg": [],
        "en": [],
    }

    for recording_name in sorted(base_results):
        base_time = float(base_results[recording_name]["median_time"])
        small_time = float(small_results[recording_name]["median_time"])

        slowdown = small_time / base_time

        language = base_results[recording_name]["expected_language"]
        slowdowns_by_language[language].append(slowdown)

        print(
            f"{recording_name:<15} "
            f"{base_time:<12.2f} "
            f"{small_time:<12.2f} "
            f"{slowdown:.2f}x"
        )

        comparison_rows.append(
            [
                recording_name,
                language,
                base_time,
                small_time,
                slowdown,
                float(base_results[recording_name]["rtf"]),
                float(small_results[recording_name]["rtf"]),
            ]
        )

    print("\nMedian slowdown by language:")

    for language, slowdowns in slowdowns_by_language.items():
        median_slowdown = median(slowdowns)
        print(f"{language}: {median_slowdown:.2f}x")

    output_path = RESULT_DIR / "whisper_comparison.csv"

    with output_path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)

        writer.writerow(
            [
                "recording",
                "language",
                "base_median_time",
                "small_median_time",
                "slowdown",
                "base_rtf",
                "small_rtf",
            ]
        )

        writer.writerows(comparison_rows)

    print(f"\nComparison saved to: {output_path}")

    labels = [row[0].removesuffix(".m4a") for row in comparison_rows]
    base_rtf = [row[5] for row in comparison_rows]
    small_rtf = [row[6] for row in comparison_rows]

    x = range(len(labels))
    width = 0.38

    fig, ax = plt.subplots(figsize=(12, 5))

    ax.bar(
        [i - width / 2 for i in x],
        base_rtf,
        width,
        label="Whisper Base",
    )

    ax.bar(
        [i + width / 2 for i in x],
        small_rtf,
        width,
        label="Whisper Small",
    )

    ax.set_xticks(list(x), labels, rotation=45, ha="right")
    ax.set_ylabel("Real-Time Factor (RTF)")
    ax.set_title("Whisper Base vs Small — Processing Performance")
    ax.legend()

    fig.tight_layout()

    graph_path = RESULT_DIR / "whisper_rtf_comparison.png"
    fig.savefig(graph_path, dpi=180)
    plt.close(fig)

    print(f"Graph saved to: {graph_path}")
