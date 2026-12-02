---
name: log-experiment
description: Create, update or conclude an A/B test or experiment record (EXP-###), and on conclusion write the learning to LEARNINGS.md and any proven win to the relevant stage playbook. Use whenever a test is planned, started, or has results.
---

# Log an experiment

**New test**
1. Read `knowledge/07-experimentation/CLAUDE.md` (rules) and `experiments/REGISTRY.md` (next ID).
2. Grep `learnings/LEARNINGS.md` for similar past tests; warn the user if it repeats a known loss.
3. Copy `experiments/_TEMPLATE.md` → `experiments/EXP-###-<kebab-name>.md`. Fill hypothesis, primary metric, budget/sample, stop date, ICE. Refuse to mark it Running without these.
4. Add a row to `REGISTRY.md` (status 🟦 Planned or ▶️ Running).

**Conclude a test**
1. Enter results (spend/visitors, primary metric per variant). Compute significance for rate metrics (two-proportion z-test); state confidence.
2. Label: ✅ ≥95% and pre-set sample reached · 🟨 80–95% or sample short · ❌ variant clearly worse · ⚪ no difference.
3. Write the decision and a specific one-line learning (with numbers).
4. Append `L-###` row to `learnings/LEARNINGS.md` with tags `store:` and `stage:`.
5. If ✅: add the rule to the "Proven playbook" table of the matching `knowledge/NN-*/CLAUDE.md`.
6. Update REGISTRY row. Suggest the next test (one line).
