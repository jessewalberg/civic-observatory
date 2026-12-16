# Agent instructions — civic-observatory-primitives

## Core rule

Agents propose; deterministic code verifies. Every invariant or review lesson becomes a lint rule, schema/type check, guard script, or real-seam spec rather than prose.

## Commands

- Install: `bun install --frozen-lockfile` (Bun only; never npm, pnpm, or yarn).
- Anti-slop & suppression lint: `bun run lint:anti-slop` and `bun run check:suppressions`.
- Guard & verification script specs (100% coverage): `bun run test:scripts`.
- Disposable persistence & migration check: `bun run verify:persistence`.
- Full deterministic local gate: `bun run verify:gates`.

## Verification pyramid & boundaries

- Follow the downward ratchet: `spec -> integration -> smoke -> E2E`. Never use full E2E as an inner edit-debug loop.
- Test against real seams (Effect layers, local `workerd`/D1, or disposable SQLite/Postgres); `anti-slop` bans module and repository mocks, fixed sleeps, and `.only`/`.skip`.
- Protected paths (`.github/`, `.githooks/`, `AGENTS.md`, `CLAUDE.md`, `oxlint.config.mjs`, `biome.json`, `tools/oxlint/`, `scripts/check-*`, `migrations/`) and lint/type suppressions are off-limits to builders without human policy approval.
- Builders work in isolated `/var/tmp` worktrees, run `verify:gates`, and publish only with OpenSSH-signed `refs/notes/attestations` verified by trusted-main `final-boss-check`.
