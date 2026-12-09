import csv
from dataclasses import dataclass
from pathlib import Path
from statistics import median
from time import perf_counter

from app.core.config import WHISPER_MODEL_SIZE
from app.services.transcription import get_transcription_model, transcribe_audio
from dataset import Recording, validate_dataset


@dataclass(frozen=True)
class BenchmarkResult:
    recording_name: str
    expected_language: str
    detected_language: str
    audio_duration: float
    model_load_time: float
    processing_times: list[float]
    median_time: float
    rtf: float
    transcript: str


def benchmark_recording(recording: Recording) -> BenchmarkResult:
    load_start = perf_counter()
    get_transcription_model()
    load_elapsed = perf_counter() - load_start

    warmup_result = transcribe_audio(recording.path)
    audio_duration = warmup_result.duration_seconds

    processing_times = []

    for run in range(3):
        start = perf_counter()
        result = transcribe_audio(recording.path)
        elapsed = perf_counter() - start

        processing_times.append(elapsed)

    median_time = median(processing_times)
    rtf = median_time / audio_duration

    return BenchmarkResult(
        recording_name=recording.path.name,
        expected_language=recording.language,
        detected_language=result.language,
        audio_duration=audio_duration,
        model_load_time=load_elapsed,
        processing_times=processing_times,
        median_time=median_time,
        rtf=rtf,
        transcript=result.text,
    )


if __name__ == "__main__":
    recordings = validate_dataset()
    results: list[BenchmarkResult] = []

    for recording in recordings:
        benchmark = benchmark_recording(recording)
        results.append(benchmark)

        print(
            f"{benchmark.recording_name}: "
            f"{benchmark.median_time:.2f}s | "
            f"RTF: {benchmark.rtf:.3f} | "
            f"Language: {benchmark.detected_language}"
        )

    print(f"\nCompleted: {len(results)} recordings")

    output_path = Path(__file__).resolve().parent / "results" / f"whisper_{WHISPER_MODEL_SIZE}.csv"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)

        writer.writerow(
            [
                "recording",
                "expected_language",
                "detected_language",
                "audio_duration",
                "median_time",
                "rtf",
                "transcript",
            ]
        )

        for result in results:
            writer.writerow([
                result.recording_name,
                result.expected_language,
                result.detected_language,
                result.audio_duration,
                result.median_time,
                result.rtf,
                result.transcript,
            ])

    print(f"Results saved to: {output_path}")
