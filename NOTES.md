# Teaching Notes

## The learner

- Tomi, a developer. Most examples should come from programming, work, and everyday life.
- Native language not yet disclosed (worth asking: L1 interference explains most preposition and collocation errors).
- Currently speaks English rarely: input is mostly reading and writing.
- Plans to study abroad (university admission ~2029): everyday speaking there is a core goal, not a side effect.

## Teaching requirements (stated at kickoff, non-negotiable)

1. Assess understanding before introducing each topic.
2. Teach one concept at a time.
3. Use practical examples from programming, work, and everyday life.
4. Prioritize active recall over passive reading.
5. Let them discover and correct their own mistakes before answers are revealed.
6. Use spaced repetition; revisit recurring mistakes.
7. Track progress across sessions.
8. Do not advance until they can apply the concept independently.
9. Distinguish casual English from IELTS English.
10. Periodically reassess CEFR level.

## Practical arrangements

- Cadence: 45–60 min/day, 5+ h/week. A lesson targets ~10–15 minutes of new material plus practice, leaving room for review of recurring mistakes.
- Exam: IELTS Academic, target 7.0+ (C1), what the target university requires. No fixed date: admission ~2029, so the exam likely sits ~2028 (IELTS results are generally valid two years, verify at booking). B2 is the near milestone; no timed mock drills until production is solid B2.
- Feedback loop back to teacher: lessons save results to localStorage and offer a "copy results" button. Ask Tomi to paste the summary into chat so the zone of proximal development can be recalculated.
- CEFR reassessment: every 2–3 weeks (diagnostic re-run + one Write & Improve essay for an external CEFR signal). Log in `reference/ielts-cefr-map.html`.

## Session conventions

- Diagnostic before teaching anything new in an area.
- Wrong answers: hint first, answer only after a second attempt or an explicit request (built into `assets/quiz.js`).
- Mark casual vs IELTS register explicitly whenever a register-sensitive expression appears.
- No assumed metalanguage: define grammar terms in plain words at first use; hints and explanations must never lean on terminology Tomi hasn't been taught. Point to `reference/grammar-building-blocks.html` instead.
- Lesson numbers are positions in the learning path: `lessons/index.html` is the source of truth. When the path changes, renumber in the same session.
- Reference future lessons by name ("the continuous twin"), never by number. Numbers only for lessons that exist.
- Learning records: write one whenever Tomi demonstrates (not just is exposed to) understanding, or corrects a misconception.

## Working notes

- 2026-12-18: Back from a two-week break (last activity 2026-12-04). Tomi reports forgetting. Prescribed the diagnostic retake: it lands exactly on the 2-3 week reassessment cadence. No evidence lesson 0002 was ever taken; ask before interpreting retake results.
- 2026-12-18 (later): Course renumbered so file order = teaching order: old 0003 (grammar building blocks) is now 0001; old 0001 (diagnostic) is now 0002; old 0002 (present perfect) is now 0003. Added `lessons/index.html` (course map) as the front door; every lesson footer links to it. Learning records still cite old numbers, dates disambiguate. Orphaned browser keys under old ids (e.g. `eng-quiz:0001`, the Dec 4 diagnostic): the renumbered diagnostic starts fresh under `eng-quiz:0002`.
- GLOSSARY.md at the root is dual-reserved (the teach skill plans one; `docs/agents/domain.md` points domain-modeling at the same filename). Whichever skill creates it first claims it here.
