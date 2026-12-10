# Test Plan

## Test data
- 10 recordings: 5 meetings (T01–T05) × 2 languages (BG, EN), 1–3 minutes each.
- Correct answers:
  - `references/*.txt`: exact transcript of each recording.
  - `references/expected/*.json`: correct tasks (description, owner, deadline day)
    and key numbers for each meeting. BG and EN share one file per meeting.

## What we compare
- **Transcription:** Whisper base vs Whisper small.
- **Summary:** the same LLM run on 3 versions of each transcript:
  1. reference transcript (perfect text, best possible case)
  2. Whisper small transcript (what the app actually uses)
  3. Whisper base transcript (cheaper model)

  This shows how transcription errors affect the summary.

## Metrics and targets
| Metric | What it means | Pass if |
|---|---|---|
| WER (corpus, per language) | % of words transcribed wrong | EN ≤ 10%, BG ≤ 30% |
| Task recall | % of real tasks the LLM found | ≥ 80% |
| Task precision | % of listed tasks that are real | ≥ 80% |
| Owner accuracy | % of found tasks with the right person | ≥ 80% |
| Key-number recall | % of key numbers kept in the output | ≥ 85% |
| Summary quality (human, 1–5) | clear, correct, nothing invented | average ≥ 4 |

LLM targets apply to the reference-transcript run. The Whisper runs are compared
against it to measure the effect of transcription errors.

## How a task is matched
A listed task matches an expected task when the deadline day is the same
(two tasks with no deadline also match). Each expected task can be matched once.
Owner "Unknown" or empty counts as no owner.

## Fixed settings
- Whisper small, CPU, INT8, beam size 5
- qwen3:4b-instruct via Ollama, temperature 0, seed 42
