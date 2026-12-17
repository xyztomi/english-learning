# english-learning

## Agent skills

### Issue tracker

Issues live in GitHub Issues (github.com/xyztomi/english-learning) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Teaching workspace

This repo doubles as an English teaching workspace (IELTS Academic, B1+ to C1) driven by the `teach` skill. Pointers:

- Mission: `MISSION.md`. Teaching preferences and working notes: `NOTES.md`.
- Course path and lesson order: `lessons/index.html`. Lesson numbers are positions in the path; renumber when the path changes.
- `learning-records/` are append-only history: never rewrite them.
- Every lesson links the shared `assets/course.css` and embeds quiz JSON read by `assets/quiz.js`.
- Run `./scripts/check.sh` before pushing: it checks engine syntax, quiz JSON pairing, unique lesson ids, and internal links.
