# Lumo Framework — implementation plan

**Plan baseline:** 2026-11-29  
**Current implementation branch:** `work/runtime-contract`  
**Status:** architecture/specification draft; no new runtime/compiler implementation or stable release exists.

## Product goal

Lumo is a browser-first JavaScript framework for static websites and interactive browser applications. It is being redesigned around a formal source language, deterministic compiler, static-first output and a browser runtime.

The target product includes:
- **ZTMF v1**, a new versioned declarative source language;
- separate ZTMF, Markdown and HTML compiler frontends;
- one typed AST/normalized IR and deterministic compiler pipeline;
- usable static HTML for each route plus a browser runtime for hydration and SPA navigation;
- one app-wide reactive state store;
- one component contract shared by declarative ZTMF and JavaScript ES modules;
- sitemap-driven route/navigation data;
- a Dev Server and production build using the same compiler core;
- an optional extension/plugin API with explicit versioning and lifecycle rules;
- Tailwind v4 compatibility without a runtime Tailwind dependency;
- accessibility, responsive layout, browser compatibility, performance and security verification;
- GitHub Releases, directly deployable browser builds and npm distribution.

The framework must remain useful without a required application backend, hidden telemetry or mandatory external service.

## Owner-approved decisions

| Area | Decision |
|---|---|
| License | Apache-2.0 |
| Distribution | GitHub Releases and compiled browser build are the priorities; npm is also intended |
| ZTMF compatibility | New versioned syntax; no legacy parser, adapter, fallback or implicit converter |
| Previous implementation | Historical reference only under `legacy/prototype/`; not imported by the new runtime |
| Branch protection | Do not enable branch protection or repository rulesets |
| Automated checks | CI, CodeQL and Secret Scanning must run on pushes and pull requests; scheduled scans remain configured |
| Website migration | `zavorateam.github.io` remains read-only until Lumo is implemented and accepted |

Because branch protection is intentionally disabled, workflow checks are automated quality gates but are not configured as GitHub-required merge checks.

## Repository baseline and current stage status

### Gate 0 — baseline and scope

Completed. The legacy repository and the downstream website consumer were inspected. The website repository has not been modified.

### Stage 1 — repository foundation

**Status: SUCCESS at the bootstrap scope.**

Created project instructions, normative compliance mapping, a tracked implementation plan, Node tooling, lockfile, syntax checks and the initial source-contract test harness. The initial tests were subsequently replaced with tests for the new specification and isolation of the historical prototype.

### Stage 2 — CI, supply-chain checks and draft release automation

**Status: PARTIAL.**

Configured:
- Node 22/24 CI, lockfile install, project checks, npm audit and SPDX SBOM;
- CodeQL security-extended analysis;
- full-history TruffleHog secret scanning;
- Dependency Review on pull requests;
- Dependabot updates;
- a Pages workflow gated on successful CI from `main`;
- tag-triggered draft GitHub Releases with source archives, SBOM and checksums.

CI, CodeQL and Secret Scanning completed successfully on the previous Stage 2 head `0ba74746d3bca8290d08c3a12bd797872601cc5d`. The current branch must pass them again after Stage 3–4 changes. Dependency Review has not yet been exercised on a pull request. Pages deployment and draft-release automation have not been run. No release, tag, npm publication or production deployment has been created.

Branch protection and repository rulesets remain unchanged and must remain disabled under the current owner decision.

### Stage 3 — ZTMF language and compiler specification

**Status: SPECIFICATION DRAFTED; implementation pending.**

Created:
- ADR 0001 documenting the new language and explicit rejection of legacy compatibility;
- ZTMF v1 grammar, lexical/semantic rules, expression restrictions and input boundaries;
- compiler pipeline specification for separate ZTMF, Markdown and HTML frontends and one normalized IR;
- archive boundary for the old prototype, removing its old entrypoints from the repository root;
- specification tests and updated project documentation.

The grammar and pipeline are proposals pending owner review. No parser, AST implementation, compiler or conformance test suite exists yet.

### Stage 4 — browser runtime, state and component contract

**Status: SPECIFICATION DRAFTED; implementation pending.**

Created:
- ADR 0002 for the ES-module browser runtime, static-first startup, app-wide state and component model;
- browser runtime v1 draft, including route resolution, navigation transactions, history, action dispatch, events, recovery and security boundaries;
- component contract v1 draft shared by declarative and JavaScript components;
- a minimal site example containing a ZTMF site manifest, page, declarative component and action module, plus a JavaScript component example.

These documents define intended behavior, not implemented behavior. Stage 4 is ready for owner architecture/API review.

**Owner checkpoint:** stop after Stages 3–4. Do not start Stage 5 until this checkpoint is reviewed.

### Stage 5 — parser/compiler implementation, developer tooling and static build

Implement the ZTMF lexer/parser and semantic validator against the reviewed specification; add typed AST and normalized IR; implement the Markdown and HTML frontends; then build deterministic static output. Add CLI, Dev Server, asset handling, source maps where appropriate and HMR. Development and production must use the same compiler core.

The release pipeline must include the compiled browser build as an asset alongside source archives. npm package entrypoints and exports are defined only when the package actually contains usable compiler/runtime modules.

### Stage 6 — styling, Tailwind and visual quality

Test with Tailwind Preflight enabled and disabled, Tailwind v4 class scanning, CSS scoping, themes, responsive reflow, keyboard interaction, reduced motion and accessibility. Add browser-based visual regression fixtures.

**Owner checkpoint:** stop after Stages 5–6 for visual and compatibility review.

### Stage 7 — hardening and release readiness

Complete parser/runtime/browser tests, adversarial input and security tests, performance budgets, a documented browser support matrix, API documentation, examples, migration guidance, SBOM and reproducible release validation.

### Stage 8 — public release approval

Prepare a GitHub Release with source archives, checksums, SBOM and the compiled browser build. Review the draft, release notes, license inventory, signatures/provenance where supported and unresolved findings. npm publication is a separate distribution action and requires a complete package, passing gates and explicit owner approval.

**Owner checkpoint:** stop after Stages 7–8. No public release or npm publication occurs automatically merely because CI passes.

### Stage 9 — downstream website migration

Only after Lumo has been implemented and accepted, migrate `zavorateam/zavorateam.github.io`. Rewrite its existing `.ztmf` files to ZTMF v1, connect the new browser build, validate all routes/assets/interactions and prepare a separate review/deployment. The website repository remains read-only until that later task is explicitly authorized.

## Quality and release gates

A release candidate must pass:
1. Deterministic parser/compiler unit and fixture tests, including malformed and adversarial input.
2. Runtime/state/action/event and component lifecycle/cleanup tests.
3. Browser integration tests for routing, history, reload, focus, keyboard, touch and failure recovery.
4. Security checks for HTML injection, URL schemes, CSS/resource origins, dependency vulnerabilities, secrets and workflow permissions.
5. Tailwind compatibility and CSS isolation tests.
6. Accessibility checks, including keyboard navigation, focus visibility, semantic output, contrast and reduced motion.
7. Cross-browser tests against the documented support matrix.
8. Reproducible browser build, artifact checksums, license inventory and release notes.
9. Independent review of the final diff and unresolved high-severity findings.

## Explicit constraints

- The website repository is read-only until Stage 9.
- No default-branch merge, public release, npm publication or production deployment is authorized by implementation work alone.
- Branch protection and repository rulesets must not be enabled without a later owner decision.
- CI, CodeQL and Secret Scanning must remain configured for pushes and pull requests.
- Do not claim specifications, examples or static checks prove product implementation or release readiness.
