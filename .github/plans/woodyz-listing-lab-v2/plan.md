# Implementation Plan: WOODYZ Listing Lab v2

**Date**: 2026-12-20 | **Spec**: User-provided “WOODYZ Listing Lab — Remaining Gaps & v2 Upgrade” PRD in the conversation

## Summary

Deliver the PRD in priority order without a framework or backend migration. First add a versioned, non-destructive IndexedDB migration from the current single-workspace records to product-scoped data, then deliver the P0 SKU catalog, corrected economics, and truthful listing/return scoring. Follow with the P1 evidence analyzer, executable rules, and user-triggered MV3 capture workflow; finish with P2 CSV import, experiment snapshots, optional economics extensions, and UI polish.

The app remains a static, browser-side application. IndexedDB remains origin-specific; GitHub Pages and localhost data remain separate, with no remote database or automatic sync. There is no login, marketplace credential collection, background scraping, or auto-publishing. Preserve existing encrypted backup/restore and the current vanilla JS, HTML, and CSS stack.

## Technical Context

- **Language/Version**: Vanilla browser JavaScript, HTML, CSS; Node.js v22.19.0 is available for tests.
- **Primary Dependencies**: No runtime dependencies. The repository has no `package.json`; tests use Node's built-in `node:test`. Playwright is not currently installed and must not be added without user approval.
- **Storage**: IndexedDB database `woodyz-personal-workspace`, currently schema version 1 with object stores projected into one active workspace; encrypted JSON backup is implemented in `backup.js`. Legacy localStorage copies are intentionally retained.
- **Testing**: `node --test` for deterministic logic and migration contracts; Playwright/Chromium for isolated browser and real IndexedDB flows after approval to add/install the test dependency.
- **Target Platform**: Static web app in a modern browser, plus the companion Chrome Manifest V3 extension.
- **Performance Goals**: Local analysis must be deterministic and responsive for the first 30 SKUs; do not make network/API calls for keyword or copy analysis.
**Constraints**: No backend or cloud database; no destructive or silent migration; preserve timestamps and backup compatibility; source and confidence must remain visible; do not report competitor phrase counts as search volume.

## Constitution Check

The conversation's accepted local-first decisions and this PRD are the project constraints for this plan; no separate `constitution.md` exists.

| Principle | Result | Plan evidence |
|---|---|---|
| Preserve vanilla stack; no API/backend or cloud database | PASS | Add behavior in existing JS/HTML/CSS and IndexedDB modules only |
| Preserve data and avoid silent overwrite/deletion | PASS | Versioned migration, v1 backup compatibility, preview/confirmation for destructive product deletion |
| Keep data per browser origin and transfer through encrypted backups | PASS | Product model remains IndexedDB-backed; no cross-device sync |
| Extension capture remains user-triggered | PASS | Popup actions only; no service-worker scraping or scheduled capture |
| Separate verified facts, observations, estimates, and inferences | PASS | Analyzer labels, source links, confidence fields, and draft verification |
| Never fabricate sales/search-volume data or auto-publish marketplace listings | PASS | Deterministic local analysis and explicit evidence labels |

## Applied Guidelines

No technology migration guideline applies: this is an in-place feature and IndexedDB schema upgrade within the existing vanilla JavaScript app.

## Implementation Steps

### Phase 1 — Foundational migration and test fixtures

#### Step 1.1: Versioned, non-destructive product data migration
- **Requirements**: REQ-003, REQ-017
- **Design inputs**: Existing `database.js` schema v1 stores (`products`, `economics`, `rules`, `daily`, `experiments`, `productCaptures`, `researchSources`, `researchState`, `appSettings`); existing prepare/validate/activate migration flow in `app.js`; encrypted backup contract in `backup.js`.
- **Description**: Introduce the v2 product-scoped records and `productId` indexes. Convert the existing active listing/economics into one product when user data exists; associate its existing captures, research, daily logs, and experiments with that product; retain global rules. Make retries idempotent, validate copied data before activation, keep the old data intact, and preserve v1 encrypted backup import compatibility. An empty/demo-only workspace must not fabricate a seller product.

**Tasks**
- [ ] T001 [Plan:1.1] Add v1 workspace and encrypted-backup fixtures plus migration idempotency, interruption, and source-preservation tests in `tests/database-migration.test.js`.
- [ ] T002 [Plan:1.1] Add IndexedDB schema v2, product-scoped records/indexes, and a validated idempotent v1-to-v2 migration in `database.js`.
- [ ] T003 [Plan:1.1] Adapt workspace load/save, backup export/restore, and legacy backup conversion to v2 while retaining v1 data and timestamps in `app.js`, `database.js`, and `backup.js`.

### Phase 2 — P0 user stories

#### Step 2.1: SKU catalog and product lifecycle
- **Requirements**: REQ-001, REQ-003
- **Design inputs**: PRD products/draft/economics model; existing single-product `state` and Listing Lab fields in `app.js` and `index.html`.
- **Description**: Add product records with UUID identity, seller SKU, listing facts/draft, economics, timestamps, and lifecycle state. Add catalog search/filter, health/competitor/experiment summaries, and Open, Duplicate, Archive, and confirmed Delete actions. Duplicate creates a fresh product identity and does not copy linked history.

**Tasks**
- [ ] T004 [US1] [Plan:2.1] Replace the singleton active product projection with product CRUD, active-product state, and safe default/legacy handling in `app.js` and `database.js`.
- [ ] T005 [US1] [Plan:2.1] Add the My Products catalog view, search/marketplace filters, summary values, duplicate/archive/delete confirmations, and responsive styles in `index.html`, `app.js`, and `styles.css`.

#### Step 2.2: Persistent product switcher and strict record scoping
- **Requirements**: REQ-002, REQ-003, REQ-013, REQ-014, REQ-015
- **Design inputs**: PRD `productId` relationships for captures, daily logs, and experiments; existing extension hash-capture receiver and record renderers in `app.js`.
- **Description**: Add a persistent active-product switcher. Scope Listing Lab, Research, Economics, Daily Log, Weekly Review, captures, research sources, and extension imports to the selected product. Preserve product ownership through import, backup, restore, and migration. Archive hides a product without removing history; hard deletion requires an impact summary and explicit confirmation.

**Tasks**
- [ ] T006 [US1] [Plan:2.2] Add the persistent product switcher and re-render all product-dependent views when the active product changes in `index.html`, `app.js`, and `styles.css`.
- [ ] T007 [US1] [Plan:2.2] Enforce `productId` filtering and assignment for captures, research sources, daily logs, experiments, extension handoffs, and JSON imports in `app.js`, `database.js`, and `backup.js`.

#### Step 2.3: Correct unit economics and break-even ACOS
- **Requirements**: REQ-004
- **Design inputs**: User-confirmed written formulas in the PRD; current `calculateEconomics()` and economics UI in `app.js` and `index.html`.
- **Description**: Calculate net sales after GST, marketplace percentage fees on gross price, return reserve, ad-adjusted contribution, price floor using `marginCoeff = 1/(1+GST) - feePct`, and break-even ACOS on gross and ex-GST bases. Return an explicit unviable-margin result when the coefficient is not positive; never hide the condition behind a denominator clamp.

**Tasks**
- [ ] T008 [US2] [Plan:2.3] Add calculation tests for the agreed ₹999 example, zero inputs, fee/GST boundaries, non-positive margin coefficient, and return reserve in `tests/economics.test.js`.
- [ ] T009 [US2] [Plan:2.3] Implement the PRD's confirmed contribution, return-reserve, price-floor, and gross/ex-GST break-even ACOS formulas with safe edge-case results in `app.js`.
- [ ] T010 [US2] [Plan:2.3] Show both ACOS bases and clear unviable-margin warnings in `index.html`, `app.js`, and `styles.css`.

#### Step 2.4: Truthful listing score and two-layer Return Shield
- **Requirements**: REQ-005, REQ-006
- **Design inputs**: PRD blank-draft behavior and fact-vs-copy requirements; current `validation()` and `renderListing()` in `app.js`.
- **Description**: Empty Title/Bullets/Description renders `—` (or 0/100) without pre-seeded score values. Track product facts provided separately from facts actually verified in draft copy. Only verified-in-copy checks count as green Return Shield passes; normalize equivalent dimensions and component-count phrases before comparison.

**Tasks**
- [ ] T011 [US3] [Plan:2.4] Add tests for empty draft, fact-only amber states, exact copy verification, normalized dimensions/counts, and unsupported claims in `tests/listing-validation.test.js`.
- [ ] T012 [US3] [Plan:2.4] Refactor listing validation/rendering to distinguish entered facts from normalized draft evidence, and remove hard-coded empty-state scores in `app.js` and `index.html`.

#### Step 2.5: Responsive Listing Health card
- **Requirements**: REQ-007
- **Design inputs**: PRD viewport targets (1280px, 1440px, 390px); current score panel and responsive rules in `index.html` and `styles.css`.
- **Description**: Keep the score action and card contents within their grid at desktop and mobile widths without horizontal overflow.

**Tasks**
- [ ] T013 [US3] [Plan:2.5] Fix Listing Health card sizing/wrapping and add viewport assertions in `styles.css`, `index.html`, and the browser UI tests.

### Phase 3 — P1 user stories

#### Step 3.1: Deterministic, product-scoped keyword gap analysis
- **Requirements**: REQ-008, REQ-017
- **Design inputs**: PRD tokenization, 1–3 grams, linked competitor threshold, and honest evidence labels; existing research signals in `app.js`.
- **Description**: Add deterministic lowercasing, punctuation cleanup, stop-word removal, conservative singular/plural normalization, and n-gram extraction. Compare only the active product with its linked captures. Report a gap only when a phrase occurs in at least two distinct linked competitors; show the source competitors and label counts “Observed in competitors,” never as search volume.

**Tasks**
- [ ] T014 [US4] [Plan:3.1] Add pure analyzer helpers and tests for normalization, n-grams, distinct-competitor counts, product isolation, and evidence labels in `app.js` and `tests/research-analysis.test.js`.

#### Step 3.2: Review objections and compliance flags
- **Requirements**: REQ-009, REQ-010, REQ-017
- **Design inputs**: PRD review-snippet objection examples, banned/promotional terms, duplicate backend terms, UTF-8 byte limit, and unit measurement flags.
- **Description**: Extract objection themes only from linked review snapshots and pair each with a specific fact-grounded preventive-bullet suggestion. Flag duplicated Title/Backend terms, Amazon India backend terms over 200 UTF-8 bytes, configured unsupported promotional claims, and missing measurements. Preserve source evidence and never claim sales/demand data.

**Tasks**
- [ ] T015 [US4] [Plan:3.2] Implement and test objection-theme suggestions, title/backend overlap, byte-limit, banned-term, and missing-measurement findings in `app.js` and `tests/research-analysis.test.js`.

#### Step 3.3: Reviewable side-by-side copy suggestions
- **Requirements**: REQ-011, REQ-017
- **Design inputs**: PRD Current-vs-Suggested review flow; existing static `generateResearchDraft()` in `app.js`.
- **Description**: Generate suggestions for Title, Bullets, Description, and Backend Search Terms. Description must be newly composed from verified product facts and relevant objection responses. Show per-field diffs and allow inline edits and individual acceptance; never overwrite existing draft fields without explicit user action.

**Tasks**
- [ ] T016 [US4] [Plan:3.3] Replace blind draft mutation with a four-field diff/review model, inline editing, per-field accept/apply actions, and tests in `app.js`, `index.html`, `styles.css`, and `tests/research-analysis.test.js`.

#### Step 3.4: Seeded, executable Rule Library
- **Requirements**: REQ-012
- **Design inputs**: PRD rule schema and six starter checks; current empty `starterState.rules`, `addRule()` prompts, and rule renderer in `app.js`.
- **Description**: Define typed rule configuration and seed the six starter rules exactly once on first schema initialization: dimensions in bullet copy, component count, material/finish accuracy, age/compatibility, Title/Backend overlap, and unverified promotional claims. Support manual, must-include-fact, max-character, banned-term, keyword-byte-limit, and no-duplicate-term checks; evaluate enabled rules against the active product and draft. Keep image/material truth checks manual when the app has no verified image-analysis source.

**Tasks**
- [ ] T017 [US5] [Plan:3.4] Add versioned rule fields, idempotent starter-rule seeding, and rule-evaluation tests in `database.js`, `app.js`, and `tests/rules.test.js`.
- [ ] T018 [US5] [Plan:3.4] Replace native prompts with accessible Add/Edit Rule modal CRUD, confidence/source/configuration fields, enable state, and links to scoring in `index.html`, `app.js`, and `styles.css`.

#### Step 3.5: Extension setup and versioned capture contract
- **Requirements**: REQ-013, REQ-017
- **Design inputs**: PRD canonical capture JSON v1; current MV3 popup, marketplace permissions, hash handoff, and app capture validator.
- **Description**: Add Extension Setup guidance and a validated paste/upload JSON fallback. Evolve the popup to explicit Capture My Listing, Save Competitor Reference, and Capture Reviews Snapshot actions; include active product selection and + Create new product, canonical marketplace identifiers, review snippets, preview, duplicate diff, and confirmation. Use a user-initiated, origin/sender-validated bridge to query the already-open app's product catalog; if the app is not open, explain how to open it rather than inventing a product list. Keep all capture user-triggered, validate schema/source/type/size at the app boundary, and preserve compatibility for already-saved legacy extension captures.

**Tasks**
- [ ] T019 [US6] [Plan:3.5] Add the Extension Setup panel/modal, supported URL/install guidance, and capture JSON paste/upload validation in `index.html`, `app.js`, and `styles.css`.
- [ ] T020 [US6] [Plan:3.5] Implement versioned capture schema, three explicit popup modes, marketplace identifiers/review extraction, app-tab catalog bridge, active-product selection, duplicate preview, and scoped host permissions in `extension/popup.js`, `extension/popup.html`, `extension/popup.css`, and `extension/manifest.json`.
- [ ] T021 [US6] [Plan:3.5] Validate and persist incoming schema v1 captures, assign product ownership, retain prior canonical-key snapshots, and test malformed/legacy/new payloads in `app.js`, `database.js`, and `tests/extension.test.js`.

### Phase 4 — P2 user stories

#### Step 4.1: Product-scoped marketplace CSV import
- **Requirements**: REQ-014, REQ-017
- **Design inputs**: PRD Amazon Seller Central and Flipkart Seller Hub mappings; existing manual daily-log fields and data model.
- **Description**: Support paste/upload, preview, and explicit import for Date, Sessions/Visits, Impressions when available, Clicks, Orders, Units, Sales, Returns, and Ad Spend. Require active-product association, identify ambiguous/unmapped columns, and preview duplicates before writing; derive CTR from clicks/impressions only when both are present.

**Tasks**
- [ ] T022 [US7] [Plan:4.1] Implement CSV parsing/mapping, validation, duplicate preview, and import tests in `app.js`, `index.html`, `styles.css`, and `tests/daily-import.test.js`.

#### Step 4.2: Daily Log empty states and product filters
- **Requirements**: REQ-014, REQ-016
- **Design inputs**: PRD empty metric/date/placeholder behavior; existing `renderDailyTable()` and daily form.
- **Description**: Filter log rows by active product, add Units and optional Impressions to the log/report model, show em dashes instead of 0.0% with no observations, fix “weekly observation” to “daily observation,” and display dates as DD/MM/YYYY or 20 Dec 2026.

**Tasks**
- [ ] T023 [US7] [Plan:4.2] Apply product filtering, Units/optional Impressions display, meaningful empty metrics, date formatting, and daily placeholder text in `app.js` and `index.html`.

#### Step 4.3: Controlled, product-scoped experiment snapshots
- **Requirements**: REQ-015
- **Design inputs**: PRD experiment fields/statuses and before/after snapshots; current `saveExperiment()` and weekly history.
- **Description**: Lock each experiment to one field/change, record before/after values and dates, select one success metric, link to productId, and support running/kept/reverted/stopped outcomes with notes. Preserve old experiments during migration without inventing their missing snapshots.

**Tasks**
- [ ] T024 [US8] [Plan:4.3] Extend experiment records and migration with productId, one-field snapshots, status, and outcome fields in `app.js`, `database.js`, and `tests/experiments.test.js`.
- [ ] T025 [US8] [Plan:4.3] Move Save next experiment into the form card and add snapshot capture, status/outcome editing, and product-filtered history in `index.html`, `app.js`, and `styles.css`.

#### Step 4.4: Cross-workspace UI and copy polish
- **Requirements**: REQ-016, REQ-017
- **Design inputs**: PRD six-workspace numbering, 3×2 card grid, overview copy, date format, and safe empty states.
- **Description**: Harmonize navigation/page numbering to 01–06; correct workbench count and grid, duplicate/mismatched eyebrow numbers, button placement, date formats, empty percentages, and public/private wording. Retain the local-first storage description and avoid implying analytics or sync that do not exist.

**Tasks**
- [ ] T026 [US9] [Plan:4.4] Apply the six-workspace numbering, balanced overview grid, corrected copy, inline action placement, consistent date/empty states, and responsive checks in `index.html`, `app.js`, and `styles.css`.

#### Step 4.5: Recommended economics extensions
- **Requirements**: REQ-018
- **Design inputs**: PRD's explicitly recommended ITC eligibility, damaged-return rate, and unit-price/quantity helper; keep optional assumptions distinct from the retail price anchor.
- **Description**: Add optional ITC/damaged-return assumptions and a separate quantity calculation without silently changing the retail price. Clearly label assumptions and explain how each affects settlement/contribution.

**Tasks**
- [ ] T027 [US10] [Plan:4.5] Add optional ITC/damaged-return economics inputs and a separate unit-price/quantity check with tests in `app.js`, `index.html`, `styles.css`, and `tests/economics.test.js`.

### Phase 5 — Cross-cutting acceptance validation

#### Step 5.1: Migration, persistence, browser, and extension acceptance
- **Requirements**: REQ-001–REQ-018
- **Design inputs**: PRD acceptance checklist; existing `tests/*.test.js`; testing strategy below.
- **Description**: Verify the full migration/backups, product isolation, exact economics outputs, draft verification, rule evaluation, all four copy suggestions, extension capture/JSON fallback, CSV import, experiments, and responsive layout. Confirm no secrets/API integrations or background capture were introduced.

**Tasks**
- [ ] T028 [Plan:5.1] Run `node --test`, syntax/manifest checks, and isolated Playwright flows against a local static server; record any browser/extension limitations and manually verify Chrome MV3 capture only in a separate profile in `tests/` and the implementation report.

## Project Structure

```text
app.js
database.js
backup.js
index.html
styles.css
extension/
  manifest.json
  popup.html
  popup.css
  popup.js
tests/
  database-migration.test.js
  economics.test.js
  listing-validation.test.js
  research-analysis.test.js
  rules.test.js
  extension.test.js
  daily-import.test.js
  experiments.test.js
.github/plans/woodyz-listing-lab-v2/
  plan.md
  research.md
  checkpoints/
    spec-to-plan.yaml
    plan-to-tasks.yaml
```

## Testing Strategy

**appType**: Static, client-rendered single-page web app with IndexedDB and a companion MV3 extension; no API backend.

### Critical Journeys
1. Upgrade a v1 workspace and encrypted backup to v2; verify original records, timestamps, and source data remain intact after reload and a failed/retried migration.
2. Create Products A and B, attach captures/logs/experiments to A, switch products, and verify no linked data leaks into B.
3. Run the agreed ₹999 economics example; verify contribution ₹144.76 (display ₹145), price floor ₹864 (ceil), break-even ACOS 24.5% gross / 28.9% ex-GST, and a clear no-feasible-floor state when the margin coefficient is non-positive.
4. Enter facts without copy, then add normalized facts to the draft; verify amber “entered” versus green “verified in draft” states and that an empty draft has no fabricated score.
5. Link two competitors and review snapshots, analyze observed gaps/objections, inspect four copy diffs, and accept one field without replacing the others.
6. Capture/import a valid v1 JSON payload for a chosen product, reject malformed or unsupported payloads, re-capture a canonical key with a visible previous-snapshot diff, and verify persistence.
7. Preview/import CSV metrics for the active product and save/review a one-field experiment with before/after values.
8. Check no horizontal overflow at 1280px, 1440px, and 390px widths.

### Validation Stack and Environment
- **Canonical existing command**: `node --test` (11 tests currently pass; no `package.json` or CI script is present).
- **Unit tier**: Node built-in `node:test`; pure calculation, tokenizer, validator, migration, rule, import, and normalization tests with deterministic fixtures.
- **Browser tier**: Playwright + headless Chromium against `python -m http.server 4173`, using an isolated temporary browser context and real IndexedDB. Node is available (`v22.19.0`); Playwright is currently unavailable. Ask the user before adding/installing Playwright as a dev dependency, per prior instruction. If approved, use Playwright as the primary browser validation tier.
- **Extension tier**: Dedicated isolated Chromium profile with the unpacked MV3 extension; test only user-triggered actions and never touch the user's active browser profile.
- **Infrastructure tier**: No backend, Docker, external database, or API. Docker daemon is unavailable and is not required.
- **External dependencies**: Amazon/Flipkart pages are mocked with saved HTML fixtures for deterministic tests; no live marketplace calls, credentials, or account sessions in automated tests.
- **Fallback matrix**:
  - `infra-tier`: No service/container needed → IndexedDB is exercised in browser context; deterministic unit tests cover conversion and validation. There is no Docker fallback requirement.
  - `browser-tier`: Playwright/Chromium → if Playwright cannot be approved/installed, run Node tests and manual browser checks in a separate profile. Gap: actual rendering, browser IndexedDB persistence, and MV3 permission behavior remain unverified.
- **Test data**: Synthetic product/competitor records with generated UUIDs; each browser test uses a fresh context and local static origin, then closes it. Never import real seller data in tests.
- **Legacy test assets**: Discovered Node tests in `tests/database.test.js`, `tests/backup.test.js`, `tests/app-capture.test.js`, and `tests/extension.test.js`; reuse and extend them. No browser E2E suite exists.
- **Acceptance criteria**: Every PRD checkbox passes; exact calculator outputs match the values above; a migration failure leaves the old data usable; writes remain scoped to the selected product; unsupported claims and search-volume fabrication never appear; extension actions require explicit user input.
- **Validation review expectations**: Check `node --test` exit code and counts, syntax/manifest references, Playwright evidence if approved, backup compatibility, real IndexedDB reload, the three target viewport widths, and separate-profile MV3 testing. Report any browser tests not run rather than claiming them passed.

## Complexity Tracking

No constitution violations or framework migrations are proposed.

## Requirement Mapping

| REQ ID | Description | Plan Items | Implementation Evidence |
|---|---|---|---|
| REQ-001 | My Products catalog with search/filter and product actions | 2.1 | `index.html`, `app.js`, `styles.css` |
| REQ-002 | Persistent active-product switcher filters every workspace | 2.2 | `index.html`, `app.js`, `database.js` |
| REQ-003 | UUID product model, indexed productId relationships, non-destructive migration | 1.1, 2.1, 2.2 | `database.js`, `app.js`, `backup.js`, migration tests |
| REQ-004 | Correct contribution, price floor, gross/ex-GST break-even ACOS, invalid-margin handling | 2.3 | `app.js`, `index.html`, `tests/economics.test.js` |
| REQ-005 | Empty listing draft has no pre-seeded score | 2.4 | `app.js`, `index.html`, `tests/listing-validation.test.js` |
| REQ-006 | Facts-entered and facts-verified-in-draft are separate states | 2.4 | `app.js`, `index.html`, validation tests |
| REQ-007 | Listing Health card has no overflow at target widths | 2.5 | `styles.css`, browser tests |
| REQ-008 | Deterministic n-gram keyword gaps from linked competitors | 3.1 | `app.js`, `tests/research-analysis.test.js` |
| REQ-009 | Review objections produce fact-grounded prevention suggestions | 3.2 | `app.js`, analysis tests |
| REQ-010 | Duplicate, backend-byte, banned-claim, and missing-measurement flags | 3.2 | `app.js`, analysis tests |
| REQ-011 | Editable side-by-side suggestions for all four copy fields | 3.3 | `app.js`, `index.html`, `styles.css`, analysis tests |
| REQ-012 | Six starter rules, modal CRUD, and executable rule checks | 3.4 | `app.js`, `database.js`, `index.html`, rule tests |
| REQ-013 | Extension setup, three user-triggered modes, product selection, v1 JSON validation/import | 3.5 | `extension/*`, `app.js`, `database.js`, extension tests |
| REQ-014 | Product-scoped CSV import for marketplace daily metrics | 4.1, 4.2 | `app.js`, `index.html`, daily import tests |
| REQ-015 | Product-scoped one-field experiments with before/after snapshots and outcomes | 4.3 | `app.js`, `database.js`, `index.html`, experiment tests |
| REQ-016 | Six-workspace numbering, overview grid, dates, and empty-state polish | 4.2, 4.4 | `index.html`, `app.js`, `styles.css` |
| REQ-017 | Local-first, user-triggered capture, honest evidence, no credentials/API publishing | 1.1, 3.1, 3.2, 3.3, 3.5, 5.1 | `database.js`, `app.js`, `extension/*`, test/acceptance evidence |
| REQ-018 | Recommended ITC/damaged-return and separate quantity-check inputs | 4.5 | `app.js`, `index.html`, `tests/economics.test.js` |
