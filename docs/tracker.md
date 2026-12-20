# ReproProof · 25-day challenge tracker

[Board](#board) · [Roadmap](#roadmap) · [Bugs](#bugs) · [Codex evidence](#codex-evidence)

This repository snapshot tracks deliverables by challenge day. It does not sync with GitHub Projects.

## Board

| Done | Next | To verify | Backlog |
|---|---|---|---|
| D01–03 research prep and PRD | D13 reliability dashboard | Real email and two-account tests | D14–17 minimization through fix verification |
| D04–07 design, database, web and API | D13 show invalid attempts | Interviews and survey responses | D18–25 benchmark through submission |
| D08–12 dashboard, capture, replay and failure matching | D13 summarize five attempts | GitHub security settings | |

## Roadmap

Days 1–7 reflect recorded work. Day 8 prioritizes integration and moves recorder work into Day 9 alongside the editor. See the [original plan](plan.md) and [acceptance checks](product.md).

| Day | Stage | Deliverable | Status |
|---|---|---|---|
| D01 | Understand | Compare recording tools and define the reproduction problem | Done |
| D02 | Understand | Choose the project identity and prepare an interview worksheet | Done |
| D03 | Define | Launch survey and document scope and acceptance criteria | Done |
| D04 | Design | Prototype the timeline and review ERD and API contract | Done |
| D05 | Build | Implement owner policies, private storage and revision tests | Done |
| D06 | Build | Deploy Next.js demo and email sign-in screens | Done |
| D07 | Build | Deploy case API and test unauthorized requests | Done |
| D08 | Build | Connect dashboard, verify authentication, audit security and seed broken/fixed checkout | Live verification pending |
| D09 | Build | Capture safe Chrome events, edit the timeline and persist a case | Built · live save pending |
| D10 | Build | Assertion picker and first executable test | Done |
| D11 | Build | Fresh-context runner and reset tests | Done |
| D12 | Build | Failure matching and negative controls | Done |
| D13 | Build | Five-run reliability report | Next |
| D14 | Build | Step removal algorithm | Planned |
| D15 | Build | Minimization fallback and comparison | Planned |
| D16 | Build | Codex package and screenshot review | Planned |
| D17 | Build | Before and after report | Planned |
| D18 | Test | Ten-case benchmark | Planned |
| D19 | Test | Comparative usability sessions | Planned |
| D20 | Review | Fix incorrect matches and privacy issues | Planned |
| D21 | Review | Code review and fresh installation rehearsal | Planned |
| D22 | Deploy | Runnable release candidate with setup guide | Planned |
| D23 | Automate | Regression CI and deliberate failure demonstration | Planned |
| D24 | Automate | Validate release workflow and compile evidence | Planned |
| D25 | Submit | Verify public links, release, demo and evidence pack | Planned |

## Bugs

| Symptom | Regression check | Fix |
|---|---|---|
| API root returned 404 | Anonymous GET / returns service metadata | [790faf8](https://github.com/shilpakha/reproproof/commit/790faf8) |
| Rejected sessions could surface as 403 | Invalid session returns 401 | [c941d68](https://github.com/shilpakha/reproproof/commit/c941d68) |
| Registration test typed before navigation finished | Wait for registration route before input | [3036b5d](https://github.com/shilpakha/reproproof/commit/3036b5d) |

## Codex evidence

Each record links to the commit that last updated it at the time of review. Record exact settings only when visible.

| Record | Model family | Reasoning effort | Evidence commit |
|---|---|---|---|
| [Day 1](../evidence/day-01.md) | Unknown | Unknown | [e77b9ca](https://github.com/shilpakha/reproproof/commit/e77b9cace8a5b00f3306f7dc5fef73a132df212c) |
| [Day 2](../evidence/day-02.md) | Unknown | Unknown | [7e6c50c](https://github.com/shilpakha/reproproof/commit/7e6c50c0add4f7787ae7afa1d1cede6dd1f775fc) |
| [Day 3](../evidence/day-03.md) | GPT-6 for PRD pass | Unknown | [0b6bdab](https://github.com/shilpakha/reproproof/commit/0b6bdabe3ea019d952c0403889875058eb7a00ea) |
| [Day 4](../evidence/day-04.md) | GPT-6 | Unknown | [dc35a44](https://github.com/shilpakha/reproproof/commit/dc35a4445b95ec5db0f5e7aa59ebc2364b8b52be) |
| [Day 5](../evidence/day-05.md) | GPT-6 | Unknown | [cc3016f](https://github.com/shilpakha/reproproof/commit/cc3016fbf8eb0124dd7be9637a0e9be034885b38) |
| [Day 6](../evidence/day-06.md) | GPT-6 | Unknown | [2e6ab47](https://github.com/shilpakha/reproproof/commit/2e6ab478ec4ed50bfa93fe39a907067c84e90a31) |
| [Day 7](../evidence/day-07.md) | GPT-6 for backend | Unknown | [790faf8](https://github.com/shilpakha/reproproof/commit/790faf8c19079d3864510bc29eab65bd4873306f) |
| [Day 8](../evidence/day-08.md) | GPT-6 | Unknown | [Implementation](https://github.com/shilpakha/reproproof/commit/0a30320) |
| [Day 9](../evidence/day-09.md) | GPT-6 | Unknown | [Implementation](https://github.com/shilpakha/reproproof/commit/a10d22a) |
| [Day 10](../evidence/day-10.md) | GPT-6 | Unknown | [Implementation](https://github.com/shilpakha/reproproof/commit/224cf94) |
| [Day 11](../evidence/day-11.md) | GPT-6 | Unknown | [Runner](https://github.com/shilpakha/reproproof/commit/2f58d82) · [Timeout fix](https://github.com/shilpakha/reproproof/commit/0ab5b40) |
| [Day 12](../evidence/day-12.md) | GPT-6 | Unknown | [Implementation](https://github.com/shilpakha/reproproof/commit/4068b8f) |
