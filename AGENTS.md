# ReproProof working agreements

Read README.md and docs/product.md before changes. Keep browser and dashboard code in TypeScript, the API in Python and migrations compatible with PostgreSQL. Only run tests against approved local fixtures. Never weaken an assertion to make a fix pass.

Use synthetic data. Exclude recordings, secrets, raw interviews and unreviewed screenshots from Git. Run relevant tests and record actual results or explain why unavailable.

For each workday, add evidence/day-NN.md with stage, task, actual model and effort if visible, rationale, prompt summary, output reviewed, corrections, tests, commit references and next step. Mark unavailable settings unknown. Use lower effort for routine formatting and compare higher effort on failure matching where appropriate. Never invent evidence or backdate work.
