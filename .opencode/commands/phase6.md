---
description: Phase 6 Calls - plan then build WebRTC signaling and call UI
---

Follow `context/AGENTS.md` rules. Work on Phase 6 only. Do not start later phases.

Read and use:
- @context/ROADMAP.md (Phase 6 section)
- @context/AGENTS.md
- @context/CALLS.md
- @context/API.md (signals)
- @context/DEPLOYMENT.md (coturn)
- @context/MOBILE-IOS.md
- @context/MOBILE-ANDROID.md

Instructions:
1. Write a short plan for Phase 6 first: list the files you will create or change and any assumptions. Then STOP and wait for my approval before coding.
2. After approval, implement only Phase 6. Follow the contracts in `context/API.md` and `context/DATABASE.md`; if code and contract disagree, fix the code or change the contract first and say so.
3. Follow `context/AGENTS.md` (server-side shared-chat/membership check on every call-signal request, no unneeded deps, no secret logging).
4. When done, run the relevant tests/typecheck/lint, then finish with the Phase 6 checklist from `context/ROADMAP.md` reporting each item as done/partial with a short note, plus how to try it and what is not done.
