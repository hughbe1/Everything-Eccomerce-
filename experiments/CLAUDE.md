# Experiments — how to log a test

> Load when: starting, updating or concluding a test. Rules for good tests: `knowledge/07-experimentation/CLAUDE.md`.

## Workflow
1. Copy `_TEMPLATE.md` → `EXP-###-short-name.md` (next free number from `REGISTRY.md`).
2. Fill **Hypothesis, Primary metric, Budget/sample, Stop date** *before* launching.
3. Add a row to `REGISTRY.md` with status `🟦 Planned` → `▶️ Running` → result.
4. When it ends: fill Results + Decision, set outcome label, then add a row to `learnings/LEARNINGS.md`.
5. If ✅ Win: copy the one-line rule into the "Proven playbook" of the relevant `knowledge/NN-*/CLAUDE.md`.

Or just ask Claude to run the `log-experiment` skill.
