---
description: Phase 5 PWA, offline, push - plan then build install/offline/push per platform
---

Follow `context/AGENTS.md` rules. Work on Phase 5 only. Do not start later phases.

Read and use:
- @context/ROADMAP.md (Phase 5 section)
- @context/AGENTS.md
- @context/OFFLINE.md
- @context/DESKTOP.md
- @context/MOBILE-ANDROID.md
- @context/MOBILE-IOS.md
- @context/PUSH.md
- @context/FRONTEND.md
- @context/API.md
- @context/DATABASE.md

Instructions:
1. Write a short plan for Phase 5 first: list the files you will create or change and any assumptions. Then STOP and wait for my approval before coding.
2. After approval, implement only Phase 5. Follow the contracts in `context/API.md` and `context/DATABASE.md`; if code and contract disagree, fix the code or change the contract first and say so.
3. Follow `context/AGENTS.md` (platform rule: offline features on mobile only; on PC network-only SW and composer disabled while disconnected; never cache /api, /uploads or WebSocket; clientId idempotency; no unneeded deps; no secret/payload logging).
4. When done, run the relevant tests/typecheck/lint, then finish with the Phase 5 checklist from `context/ROADMAP.md` reporting each item as done/partial with a short note, plus how to try it and what is not done.
