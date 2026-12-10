# Error analysis

What goes wrong in the pipeline, why, and how it could be fixed.
The numbers come from `results/summary_scores.csv`, `results/human_ratings.csv`
and `results/whisper_wer_comparison.csv`.

**Setup:** Whisper small/base (CPU, INT8, beam size 5) and qwen3:4b-instruct
via Ollama (temperature 0, seed 42). The LLM was run on three transcript
versions: the correct reference text, Whisper small and Whisper base.

## Overview

| Average score | Reference BG | Reference EN | Small BG | Small EN | Base BG | Base EN |
|---|---|---|---|---|---|---|
| Task precision | 0.83 | 0.87 | 0.82 | 0.83 | 0.72 | 0.93 |
| Task recall | 0.89 | 0.96 | 0.81 | 0.96 | 0.76 | 1.00 |
| **Owner accuracy** | **0.45** | **0.44** | **0.00** | **0.35** | **0.00** | **0.21** |
| Key-number recall | 0.76 | 0.86 | 0.76 | 0.87 | 0.63 | 0.82 |

| Human rating (1–5) | Summary | Topics | Decisions | **Tasks** | Overall |
|---|---|---|---|---|---|
| Reference transcript | 3.7 | 4.6 | 3.9 | **1.7** | 3.3 |
| Whisper small | 3.7 | 4.5 | 3.8 | **1.6** | 3.1 |

The assistant finds the tasks, topics and decisions well. It fails at **who**
has to do a task and **when** (the exact date). The four cases below explain why.

---

## Case 1: a misheard name is copied into the summary (error propagation)

**What happened.** Whisper wrote the name "Йони" as **"Иони"** in every
Bulgarian transcript where it heard the name, and "Yoni" as **"Oni"** or
**"Uni"** in some English ones. The LLM copied the wrong spelling into the
summary and into the task owner field.

| Recording | Correct | Whisper small | Whisper base |
|---|---|---|---|
| T01-BG, T03-BG | Йони | Иони | Иони |
| T02-BG | Йони | name missing | Иони |
| T04-BG | Йони | Иони | name missing |
| T05-BG | Йони | name missing | name missing |
| T02-EN | Yoni | Oni | Uni |
| T03-EN, T05-EN | Yoni | Yoni | Oni |

**Cause.** Rare names are hard for speech recognition: the model prefers
spellings it has seen often. The LLM cannot know the name is wrong, because it
only sees the text it receives.

**Effect on the scores.** Bulgarian owner accuracy drops from **0.45** with the
correct transcript to **0.00** with both Whisper models. The same LLM with the
same prompt does better only because the text is correct. An error at the start
of the pipeline flows into every step after it.

**Possible fix.** Pass a list of participant names to Whisper as a hint
(`initial_prompt`) or let the user correct names before the summary step.

---

## Case 2: the transcript does not say who is speaking

**What happened.** Even with the correct transcript, only about **45%** of the
owners are right. Yulian is **never** named as an owner.

**Cause.** The transcripts are plain text without speaker names. In every
meeting, the only spoken name is the greeting "Hi, Yoni!", and Yulian's name is
never said at all. So when someone says "I will confirm the list", the model
cannot know who "I" is. It reacts in three ways:

- it gives the task to the only name it knows (Yoni), even when Yulian said it
- it leaves the owner empty ("Unknown", `null`, "не указан")
- it **invents** a name that does not exist in the meeting: "Андрей" (T05-BG,
  reference), "Миша" (T05-BG, base), "Peter", or uses words like "I", "Hi" and
  "Team" as names

The human ratings show the same: tasks get **1.7/5** even with the correct
transcript, and the comments repeat "грешен отговорник" (wrong owner).

**Possible fix.** Speaker diarization: a model that splits the audio by
speaker ("who spoke when"), so the transcript becomes
"Yulian: I will confirm the list". This is the most important next improvement.

---

## Case 3: the model invents the year of a deadline

**What happened.** Of **156** deadlines in all 30 outputs, **143** were written
as a full date with a year, although no year is ever said in the meetings. The
years are guesses: **2023** (124 times), 2024 (11) and 2016 (8), never the
correct one.

**Cause.** The LLM does not know today's date. When it turns "the eleventh of
December" into a date, it fills the year from its training data. The schema
asks for the deadline "exactly as said in the transcript", but the model does
not always follow that instruction.

**Effect on the scores.** The automatic scores do not see this error, because
tasks are matched by the **day** only. The human rater does: "произволна година"
(random year) appears in almost every comment and is one of the reasons the
tasks score so low.

**Possible fix.** Put the meeting date in the prompt, or keep the deadline as
free text and only format it in the frontend.

---

## Case 4: the WER score is not always fair to Whisper

WER counts every word that differs from the reference text. Two recordings show
that a high WER does not always mean a bad transcript.

**T04-EN: Whisper small is worse than base (15.0% vs 12.3%).** Most of the
extra errors are **formatting**, not hearing mistakes: small writes "€3000"
where the reference says "3000 euros". That counts as one wrong word plus one
missing word ("euros" is missing 13 times). Writing "11" instead of "eleventh"
and "will" instead of "'ll" is also counted as an error. The meaning is
correct.

**T05-BG: the worst recording (WER 74% base, 49% small).** Two things add up:

- Real recognition errors: "обоченьето" (обучението), "тръговски ладео"
  (търговския отдел), "декембри" (декември), "друговне дряване" (друго внедряване).
- The speech does not match the script exactly. Whisper wrote **104** words
  that are not in the reference, many of them natural speech: "здрасти",
  "чакай сега", "ок", "добре", or synonyms like "обаче" for "но". This suggests
  the speakers did not read the script word for word, so part of the WER
  measures the script, not Whisper. (To confirm, listen to the recording.)

**Possible fix.** Normalise numbers and currency (e.g. "eleventh" → "11",
"€3000" → "3000 euros") before calculating WER, and record test meetings by
reading the script exactly.

---

## What works well

- **Finding tasks:** recall is 0.89–0.96 with the correct transcript and stays
  above 0.75 with every Whisper model.
- **Topics and decisions:** rated 4.6 and 3.9 out of 5.
- **English transcription:** WER 4–15% with both Whisper models.
- **Whisper small for Bulgarian:** WER drops from 58.5% (base) to 33.5% (small)
  over all Bulgarian recordings, which is why the app uses small.

## Summary of fixes

| Problem | Fix | Effort |
|---|---|---|
| Wrong or missing owners | speaker diarization | large |
| Misheard names | names as a hint to Whisper, or user correction | small |
| Invented year | meeting date in the prompt | small |
| Unfair WER | normalise numbers and currency | small |
