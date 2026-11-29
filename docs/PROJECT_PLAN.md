# Lumo Framework — implementation and release plan

**Plan baseline:** 2026-11-29  
**Current branch:** work/ztmf-integration-hardening (based on PR #2 multi-route head)  
**Current milestone:** ZTMF 1.0 source contract and cooperative MOLT runtime preview  
**Release status:** preliminary implementation; no public release exists.

## Product goal

Lumo is a browser-first framework and compiler for static websites and interactive browser applications. Its .ztmf source is intended to be a web-oriented pre-form of the owner's MOLT programming language, combined with the existing ZTMF HTML/content and component syntax.

The target product includes:
- MOLT language integration and a versioned .ztmf source format;
- a parser, AST, semantic/type validation and normalized compiler representation;
- authored HTML content and ZTMF component declarations;
- JavaScript component modules under one component contract;
- one application-wide reactive store and deterministic action dispatch;
- multi-route static output and browser-side navigation;
- a Dev Server and production build using one compiler core;
- Markdown and standalone HTML inputs as separate frontends;
- optional extensions/plugins with explicit versioning and lifecycle rules;
- Tailwind v4 compatibility without a runtime Tailwind dependency;
- browser, security, accessibility, performance and reproducible-build verification;
- GitHub Releases, a deployable browser build and npm distribution.

The application must remain usable without a required backend, hidden telemetry or mandatory external service.

## Owner decisions

| Area | Decision |
|---|---|
| License | Apache-2.0 |
| Distribution | GitHub Releases and compiled browser build first; npm is also intended |
| Source language | Exact header <!DOCTYPE ztmf 1.0>; preliminary MOLT programming layer plus existing ZTMF component syntax |
| Legacy compatibility | No old parser, adapter, fallback or implicit syntax conversion |
| Component props | Implemented MOLT expression subset, evaluated against current state; optional component update lifecycle |
| Task execution | Explicit async tasks, cooperative task context, direct runtime calls and configurable scheduler/concurrency policy |
| Branch protection | Do not enable branch protection or repository rulesets |
| Automated checks | CI, CodeQL and Secret Scanning on pushes and pull requests; scheduled scans retained |
| Downstream website | Read-only until Lumo is implemented and explicitly accepted |

The canonical MOLT grammar and static semantics remain authoritative. The current preliminary MOLT subset must be reconciled with the main MOLT project specification before its syntax is declared stable.

## Stage report

### Stage 1 — repository foundation

**SUCCESS at bootstrap scope.** Project instructions, Design Canon compliance map, implementation plan, Node tooling, lockfile and initial tests were created. The npm package remains private.

### Stage 2 — CI and supply-chain gates

**PARTIAL.** Node 22/24 CI, npm audit, SPDX SBOM, CodeQL, full-history secret scanning, Dependency Review, Dependabot, Pages gating and draft GitHub Release automation are configured. CI, CodeQL and Secret Scanning were confirmed successful on the previous validated commit. Dependency Review has not yet been exercised on a PR; Pages deployment and draft-release automation have not been run.

Branch protection remains disabled as explicitly requested.

### Stage 3 — source language direction

**SUCCESS as an owner-directed redesign; language conformance remains PARTIAL.**

The earlier standalone ZTMF v1 DSL and its ADR are marked superseded. ADR 0003 and docs/spec/ztmf-1.0-molt-source.md establish the ZTMF 1.0 source contract with a preliminary MOLT programming layer:
- exact source declaration <!DOCTYPE ztmf 1.0>;
- preliminary MOLT-style let, fn, task, struct, enum, match, typed parameters, expressions and unit literals;
- a cont block containing authored HTML;
- the existing components = name { ... }, ... component declaration shape;
- explicit imports for JavaScript component modules.

The grammar is an implemented preliminary subset, not the complete canonical MOLT language. Component properties compile from the implemented expression subset and re-evaluate against state snapshots. Tasks are explicitly started through a runtime with configurable cooperative scheduling and direct function invocation.

### Stage 4 — parser, AST and JavaScript generation

**PARTIAL implementation.**

Implemented:
- tokenizer and syntax errors with source positions;
- top-level parser for imports, metadata, state, functions, tasks, structs, enums and body/component declarations;
- expression and statement AST;
- JavaScript generation for the implemented expression and statement subset;
- literal initial-state extraction.

Outstanding:
- full canonical MOLT parser and semantic/type checker;
- generic, ownership, trait and broader pattern/type semantics;
- compile-time validation of all imported module symbols and component props;
- conformance against the canonical MOLT grammar.

### Stage 5 — static compiler and CLI

**PARTIAL implementation.**

Implemented:
- project compiler entrypoint;
- static HTML generation;
- action module and versioned runtime manifest output;
- local CSS/icon/component module copying;
- project-root and same-origin resource boundary checks;
- temporary-stage build with backup/restore behavior;
- CLI commands check and build.

The page compiler builds one page per source entry. The ztmf-site/1.0 manifest now emits independent static route directories and a route manifest with ordinary links. SPA route replacement, shared state across routes and custom deployment base paths remain unimplemented.

### Stage 6 — browser runtime and component execution

**PARTIAL implementation.**

Implemented:
- ES module browser runtime, no legacy window.Lumo global;
- app-wide immutable state snapshots;
- synchronous action reducers and atomic patch validation;
- DOM state bindings and delegated action events;
- built-in bg, theme and back components;
- imported JavaScript components with a versioned descriptor, mount points, AbortSignal and cleanup;
- runtime validation for component root/prop/event contracts and same-origin build-directory module paths;
- first-party ESM backgrounds for blob, cubic and cnprtcl with reduced-motion, hidden-tab and teardown handling.

Outstanding:
- route-aware navigation and transactional route replacement;
- declarative component-file frontend;
- robust component updates, hydration reconciliation and complete slot semantics;
- error boundaries and recoverability for all lifecycle paths;
- browser integration tests and accessibility testing.

### Stage 7 — developer experience and multi-source pipeline

**NOT STARTED.**

Add Dev Server, HMR, incremental invalidation, source maps, multiple route compilation, Markdown frontend, standalone HTML frontend and a complete shared IR. Development and production must call the same compiler core.

### Stage 8 — styling and visual quality

**NOT STARTED.**

Verify Tailwind v4 class scanning, Preflight enabled/disabled, CSS scoping, themes, responsive layouts, keyboard interactions, reduced motion and accessibility. Add screenshot-based browser regression fixtures.

### Stage 9 — security and reliability hardening

**PARTIAL BASELINE ONLY.**

The current implementation rejects unknown URL schemes, absolute/backslash paths and project-root path escape, validates action patches and avoids eval/Function. Runtime module URLs are confined to same-origin build subdirectories. CSS @import, url(), expression(), behavior and -moz-binding are rejected until dependency-aware copying exists. Component descriptor/props/event validation and partial failure cleanup are implemented. Adversarial parser tests, comprehensive browser XSS/URL/CSS tests, CSP checks, a working Dependency Review API, lifecycle fault-injection and leak tests remain outstanding.

### Stage 10 — initial integrated MOLT-pre 0.1 baseline (historical)

**SUCCESS at the previous implementation scope. Superseded as the active source contract by Stage 10.1.**

The previous implementation passed its own preview gates on code commit e2077e9e88a3c1dc88110a1f3bb28cfc2949d6a3:

- Lumo CI run [46270202948](https://github.com/zavorateam/lumo-framework/actions/runs/46270202948): Node 22 and Node 24 jobs succeeded, including source-contract tests, production dependency audit, CLI check/build, output checks, manifest checks and SPDX SBOM generation/upload.
- CodeQL run [46270203013](https://github.com/zavorateam/lumo-framework/actions/runs/46270203013): workflow succeeded and reported 20/20 JavaScript files scanned. This is scan execution evidence, not proof that no vulnerabilities exist.
- Secret Scanning run [46270202922](https://github.com/zavorateam/lumo-framework/actions/runs/46270202922): configured full-history scan workflow succeeded.

Those results validate the historical MOLT-pre 0.1 implementation only. They are not evidence for the revised ZTMF 1.0 parser, task runtime or reactive component-property implementation below.

### Stage 10.1 — ZTMF 1.0 source and MOLT runtime expansion

**SUCCESS — integrated preview scope. Not a stable or production release.**

Owner-approved decisions implemented:
- source declaration is exactly **&lt;!DOCTYPE ztmf 1.0&gt;**;
- keep **body { cont { ... } components = ... }** as the ZTMF content/component layer;
- allow the implemented MOLT expression subset in component props and recalculate values from current state snapshots;
- keep programming execution flexible: direct runtime calls, explicit tasks, cooperative pause/stop/yield/sleep and a replaceable scheduler;
- do not impose a React-/Angular-style component or execution model.

Delivered in branch **work/molt-precompiler-v2**:
- ZTMF 1.0 parser contract; the old MOLT-pre 0.1 source header is rejected;
- parsed MOLT expression trees for named and positional component properties;
- generated component-props resolver evaluated against the current app state;
- JavaScript component update(props, context) lifecycle and live props/state context access;
- task runtime with direct function invocation, task start/run/stop, active task inspection, concurrency policies and scheduler configuration;
- copied task runtime module in the static build;
- updated examples, package scripts, source-format specification, ADR, README and CI contract checks.

**Verification evidence for source commit 2d6d7b62d5f590010c9cf8b93660c5a2815c2646:**
- [Lumo CI run 46273372235](https://github.com/zavorateam/lumo-framework/actions/runs/46273372235) — SUCCESS. Node 22 and Node 24 jobs passed; 17/17 tests passed on Node 22; npm audit --omit=dev --audit-level=high reported 0 vulnerabilities; ZTMF CLI check/build smoke tests, output/manifest checks and SPDX SBOM generation/upload passed.
- [CodeQL run 46273372280](https://github.com/zavorateam/lumo-framework/actions/runs/46273372280) — SUCCESS. CodeQL analyzed 21/21 JavaScript files and uploaded SARIF results. This records successful analysis execution; it is not a claim that the repository has no security alerts.
- [Secret Scanning run 46273372327](https://github.com/zavorateam/lumo-framework/actions/runs/46273372327) — SUCCESS. The workflow checks out full history (fetch-depth: 0); TruffleHog reported 0 verified and 0 unverified secrets for the scanned history.

The task scheduler is cooperative rather than preemptive. A task can be paused or stopped at runtime checkpoints and managed sleep/yield boundaries, but arbitrary synchronous JavaScript and promises that ignore AbortSignal cannot be forcibly interrupted.

The canonical MOLT grammar and semantics remain an external dependency. The implementation is still a preliminary subset and must not be described as fully MOLT-compatible until compared with the canonical MOLT specification. Full language conformance, SPA route navigation, dev server/HMR, browser/accessibility/visual QA and release-readiness gates remain outstanding.

### Stage 11 — release readiness and distribution

Prepare reproducible source archives, SBOM, checksums and the compiled browser build for GitHub Releases. Verify package contents, npm exports and install-from-tarball behavior. Run security, browser, accessibility, performance and license gates. Keep npm publication and public release as explicit separate owner-approved actions.

### Stage 12 — downstream website migration

Only after Lumo has been implemented and accepted, migrate zavorateam/zavorateam.github.io. Rewrite existing .ztmf files to the agreed ZTMF 1.0 source contract and current MOLT layer, validate every route, asset and interaction, then prepare a separate review and deployment. The website repository remains read-only until this stage is explicitly authorized.

## Release quality gates

A release candidate must pass:
1. Canonical MOLT language conformance and deterministic parser/compiler fixture tests.
2. Multi-route static build and reproducible double-build checks.
3. Runtime/state/action/event and component lifecycle/cleanup tests.
4. Browser integration for routing, history, reload, keyboard, touch, focus and failure recovery.
5. Security tests for markup, URLs, CSS/resource origins, path traversal, CSP and dependencies.
6. Tailwind compatibility, accessibility and responsive visual tests.
7. Documented cross-browser matrix and performance budgets.
8. Source/browser artifacts, checksums, license inventory, SBOM and npm package verification.
9. Independent review of unresolved critical/high findings and the final diff.

## Explicit constraints

- The downstream website repository stays read-only until Stage 12.
- No default-branch merge, public release, npm publication or production deployment is authorized by implementation work alone.
- Branch protection and repository rulesets remain disabled.
- CI, CodeQL and Secret Scanning must remain configured for pushes and pull requests.
- Specifications, examples, syntax tests and one-page output must not be presented as a complete production-ready framework.
