# 0002. Stages are personal readings, not grades

**Status:** accepted, 2026-12-07. Thresholds are proposals to tune against real use.

**Decision.** Forging, Refinement and Equilibrium describe where each activity stands against *that person's own starting point*. The rules live in `src/progress/journey.ts` (`RULES`).

**Why.** Urge count alone is ambiguous: fewer urges can mean progress, avoidance or less recording, and the count rises at first because the person is noticing more. A fixed number would also mean different things for 45 urges a day and 3.

**How.**
- The starting point is the first 14 *observed* days. A day counts as observed if it has a record or was marked quiet, so silence is never mistaken for improvement.
- A stage is reached after consecutive weekly readings (3 for Refinement, 4 for Equilibrium) over the latest fortnight, so one good fortnight is not enough.
- Equilibrium also asks that urges are mostly mild or moderate and nearly all resisted, and uses the person's own "natural" number when they set one.
- Refinement can also be reached when urges are no fewer but much lighter.
- A reached stage is kept. If a stretch is busy the app says so gently and does not move the person back.

**Guardrails.** No scores, rankings, comparisons between people, or colours that read as failure. Honest check-ins are the only thing rewarded.

**Open.** The thresholds come from reasoning, not data. The 30-day personal test in the plan is where to check them.
