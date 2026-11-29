# Lumo Framework — implementation plan

**Plan baseline:** 2026-11-29  
**Implementation branch:** `work/foundation-ci`  
**Status:** active engineering work; no stable release exists yet.

## Product goal

Turn the legacy Lumo prototype into a documented, testable, browser-first JavaScript framework for static sites and applications.

The target product is expected to include:

- A formal, versioned ZTMF grammar and a compiler pipeline that produces a validated intermediate representation.
- Source support for the new ZTMF format, ordinary Markdown and HTML inputs, with explicit escaping and trust rules.
- Static production output and a development server using the same compiler pipeline.
- A browser runtime for SPA navigation and interactive components.
- One component contract shared by declarative ZTMF components and programmatic JavaScript components.
- A centralized global reactive-state model, subject to a detailed state/event contract.
- Sitemap-driven navigation generation and deterministic route resolution.
- An optional extension/plugin API with explicit versioning and lifecycle rules.
- Tailwind CSS compatibility without making Tailwind a runtime dependency.
- Accessibility, responsive layout, browser compatibility, performance and security verification.
- Reproducible development, CI quality gates and traceable GitHub releases.

The framework must remain useful without a required application backend, hidden telemetry or mandatory external service.

## Delivery sequence

### Gate 0 — baseline and scope

Record the current default branch, commit, repository state, existing consumers and externally visible contracts. Keep the current website repository read-only. This gate was completed by the initial repository inspection; the implementation branch begins at the recorded `main` baseline.

### Stage 1 — repository foundation

Create explicit project instructions, normative compliance mapping, a tracked implementation plan, reproducible Node tooling and bootstrap tests for the observed legacy contract. Keep the npm package private until distribution, licensing and API decisions are approved.

**Acceptance:** clean dependency install; syntax checks and bootstrap tests pass; no changes to the default branch.

### Stage 2 — CI, supply-chain checks and draft release automation

Add pull-request and branch CI, syntax/tests, CodeQL, dependency review, secret scanning and GitHub Actions hardening. Ensure any existing Pages deployment can only run after validation and does not publish an unverified build. Add tag-driven creation of a draft GitHub Release containing source archives, SPDX SBOM and checksums.

**Acceptance:** Node 22/24 CI passes; secret scanning passes; CodeQL completes; dependency review is exercised on a PR before merge; Pages deployment is gated on successful CI; draft-release workflow passes on a test tag only after owner approval. Do not publish npm packages or publish the draft as a stable release.

**Owner checkpoint:** stop after Stages 1–2 and review the diff, test results, licensing and distribution decisions.

### Stage 3 — language and compiler specification

Define the new ZTMF grammar, lexical rules, diagnostics, AST/IR, Markdown/HTML boundaries, asset resolution, URL policy and compiler pipeline. Add fixtures and negative tests before replacing legacy parsing.

### Stage 4 — browser runtime and component contract

Define router semantics, global state/reactivity, event delivery, component registration, props, children, lifecycle, error boundaries, cleanup and compatibility adapters.

**Owner checkpoint:** stop after Stages 3–4 for architecture/API approval.

### Stage 5 — developer tooling and static build

Implement one compiler pipeline for Dev Server and production build, then add CLI, asset handling, source maps where appropriate, HMR and deterministic static output.

### Stage 6 — styling, Tailwind and visual quality

Test with Tailwind Preflight enabled and disabled, Tailwind v4 class scanning, CSS scoping, themes, responsive reflow, keyboard interaction, reduced motion and accessibility checks. Add browser-based visual regression fixtures.

**Owner checkpoint:** stop after Stages 5–6 for visual and compatibility approval.

### Stage 7 — hardening and release readiness

Complete parser/runtime/browser tests, security tests, performance budgets, browser matrix, API documentation, examples, migration guide, SBOM and release validation.

### Stage 8 — public release approval

Review and publish the draft GitHub Release only after Stage 7 passes, the license has been approved and the owner explicitly approves the release. npm publication remains disabled until its package scope and distribution contract are separately approved.

**Owner checkpoint:** stop after Stages 7–8. No stable release is declared until the release checklist is independently verified.

### Stage 9 — downstream website migration

Only after the new Lumo framework is implemented and accepted, migrate `zavorateam.github.io` to it. Rewrite existing `.ztmf` files for the new format, validate every migrated route and interactive feature, then prepare a separate review and deployment. The website repository remains read-only until that later task is explicitly authorized.

## Quality and release gates

A release candidate must pass:

1. Deterministic parser/compiler unit and fixture tests, including malformed and adversarial input.
2. Runtime/component lifecycle and cleanup tests.
3. Browser integration tests for routing, history, reload, focus, keyboard, touch and failure recovery.
4. Security checks for HTML injection, URL schemes, CSS/resource origins, dependency vulnerabilities, secrets and workflow permissions.
5. Tailwind compatibility tests and CSS isolation checks.
6. Accessibility checks, including keyboard navigation, focus visibility, semantic output, contrast and reduced motion.
7. Cross-browser tests against the documented support matrix.
8. Reproducible build, artifact checksums, license inventory and release notes.
9. Independent review of the final diff and unresolved high-severity findings.

## Explicit constraints

- The website repository is read-only until the downstream migration phase.
- No npm publish, production deploy, published release, default-branch merge or repository-setting change is included in the current implementation authorization.
- Do not select a project license, npm scope, browser support matrix or breaking-change policy by assumption.
- Do not claim the old README examples define the complete language grammar.
- Do not label bootstrap tests as complete product test coverage.
