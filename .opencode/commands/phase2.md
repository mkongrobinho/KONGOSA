---
description: Phase 2 Core messaging - plan then build chats, websocket, and chat UI
---

Follow `context/AGENTS.md` rules. Work on Phase 2 only. Do not start later phases.

Read and use:
- @context/ROADMAP.md (Phase 2 section)
- @context/AGENTS.md
- @context/API.md
- @context/DATABASE.md
- @context/BACKEND.md
- @context/FRONTEND.md
- @context/DESIGN-SYSTEM.md
- @context/DESKTOP.md

Instructions:
1. Write a short plan for Phase 2 first: list the files you will create or change and any assumptions. Then STOP and wait for my approval before coding.
2. After approval, implement only Phase 2. Follow the contracts in `context/API.md` and `context/DATABASE.md`; if code and contract disagree, fix the code or change the contract first and say so.
3. Follow `context/AGENTS.md` (server-side membership checks on every message/read/delivered/typing/history request, plain-text rendering, parameterised SQL, clientId idempotency, tokens only, no unneeded deps, no secret logging).
4. When done, run the relevant tests/typecheck/lint, then finish with the Phase 2 checklist from `context/ROADMAP.md` reporting each item as done/partial with a short note, plus how to try it and what is not done.
