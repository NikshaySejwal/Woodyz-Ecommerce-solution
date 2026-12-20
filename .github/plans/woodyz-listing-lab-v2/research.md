# Resolved PRD Decisions

**Date**: 2026-12-20
**Source**: User-provided WOODYZ Listing Lab Gap PRD and follow-up clarification

## Economics formulas are authoritative

- **Decision**: Implement the formulas exactly as written in the PRD; the user confirmed this choice.
- **Rationale**: `adRoom` excludes ad cost but subtracts all non-ad expenses, including the ₹40 fixed fee and ₹12 expected return reserve. This yields ₹244.76 ad room for the supplied case.
- **Expected test values**: Contribution ₹144.76 (rounded display ₹145); price floor `ceil((fixed costs + minimum contribution) / margin coefficient)` = ₹864; break-even ACOS ≈24.5% gross / 28.9% ex-GST.
- **Alternative rejected**: Hard-code outputs separately from the specified formulas.

## Product identity and legacy data

- Use the PRD's UUID `productId` as the stable primary key and relationship target; SKU is an editable seller-facing field, not a foreign key.
- Migrate the current active listing into one product only when it contains real user data. Attach its existing captures, sources, daily records, and experiments to that migrated product; keep rules global. Do not create a fabricated product for an empty workspace.
- Make the migration retryable and validated; keep original database/localStorage copies and v1 encrypted backups usable until v2 data is verified.
- Archive is non-destructive. Product deletion requires a confirmation with linked-record counts; confirmed deletion removes its linked records. Duplicate copies product facts/draft/economics into a new UUID but does not clone research, logs, or experiments.

## Test and environment decisions

- No application backend or Docker-managed dependency exists or is needed.
- Node.js 22.19.0 is available. The project currently uses built-in `node:test`; there is no `package.json`.
- Playwright is not installed. Because the user previously required approval before adding a dev dependency, browser E2E remains gated on that approval. Until then, automated coverage is Node tests plus manual testing in an isolated browser profile; do not claim those checks cover real browser IndexedDB or MV3 permissions.
- No migration/transformation guideline applies to this vanilla JavaScript feature upgrade.
