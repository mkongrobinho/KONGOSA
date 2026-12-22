---
description: Phase 7 Hardening and launch - plan then security, tests, deploy, release checks
---

Follow `context/AGENTS.md` rules. Work on Phase 7 only.

Read and use:
- @context/ROADMAP.md (Phase 7 section)
- @context/AGENTS.md
- @context/SECURITY.md
- @context/TESTING.md
- @context/DEPLOYMENT.md
- @context/API.md
- @context/DATABASE.md

Instructions:
1. Write a short plan for Phase 7 first: list the files you will create or change and any assumptions. Then STOP and wait for my approval before coding.
2. After approval, implement only Phase 7. Follow the contracts in `context/API.md` and `context/DATABASE.md`; if code and contract disagree, fix the code or change the contract first and say so.
3. Follow `context/AGENTS.md` (no secrets in code/logs, parameterised SQL, membership checks, no unneeded deps).
4. When done, run the relevant tests/typecheck/lint, then finish with the Phase 7 checklist / release checklist from `context/ROADMAP.md` and `context/DEPLOYMENT.md` reporting each item as done/failed/needs-me with a short note, plus how to try it and what is not done.
