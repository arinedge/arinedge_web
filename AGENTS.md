# ArinEdge Portal Session Instructions

At the beginning of every Codex session in this repository, read these files before analyzing or changing stock-page, API, backend, or database behavior:

1. `DB_OVERVIEW.md`
2. `BACKEND_OVERVIEW.md`

Treat them as routing documents, not substitutes for current verification. Re-check live schema or code when a task changes the API contract, database tables, freshness assumptions, or source-of-truth logic.

For stock workspace changes:

- The frontend repository is this repository.
- The paired FastAPI backend is `/Users/madhusha/companies/arinedge/dev/portal/backend`.
- Keep changes scoped literally to the requested component or route.
- Never fabricate metrics. Return and render `null`, `—`, zero counts, or explicit missing states as appropriate.
- Preserve source timestamps because price, fundamentals, NSE reference tables, F&O, events, and Nexus data refresh independently.
- Run the Angular production build after frontend changes.
- Run Python syntax checks and a real read-only SBIN workspace validation after backend snapshot changes.
- Do not trust a table merely because it contains SBIN rows; check freshness and semantic quality first.

When either overview becomes stale, update it in the same change that alters the corresponding schema, query, endpoint, or frontend contract.
