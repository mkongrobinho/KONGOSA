---
description: Review current git diff against KONGOSA contracts and rules (no code changes)
---

Review only. Do NOT make code changes.

Read:
- @context/AGENTS.md
- @context/API.md
- @context/DATABASE.md

Instructions:
1. Inspect the current git diff (`git status`, `git diff`, and staged diff if any).
2. Review the changes against `context/AGENTS.md`, `context/API.md`, and `context/DATABASE.md`.
3. Report mismatches and risks without changing code. For each issue give: severity, file:line, what conflicts with which rule/contract, and the suggested fix.
4. Also flag: missing server-side membership/authorization checks, non-parameterised SQL, secrets or secret logging, HTML injection risks, missing clientId idempotency, service-worker caching of /api,/uploads,/ws, offline/PWA behavior that violates the mobile-only offline rule, missing tests for changed behavior, and contract/doc drift.
5. If there are no issues, say so clearly and note any residual risk or untested areas.
