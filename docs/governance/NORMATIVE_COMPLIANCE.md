# Normative compliance map

**Status:** implementation assessment; not a certification.  
**Last assessed:** 2026-11-29.  
**Scope:** the Lumo Framework repository and its future compiler, browser runtime and tooling.

## Normative sources

- kanon_proektirovaniya.docx: 15 ecosystem-wide principles, dated 2026-11-02.
- QUARTZ_CODING_AGENT_CONSTITUTION.md: v2.0, dated 2026-11-02.
- QUARTZ_PRINCIPLES_RAW_AND_BALANCED_INSTRUCTION.md: revision 3.0, dated 2026-11-02.

The source documents remain normative. This map translates them into Lumo-specific engineering checks; it does not replace them.

## Design Canon: 15 principles

| # | Principle | Lumo implementation obligation | Verification evidence | Current status |
|---:|---|---|---|---|
| 1 | Unambiguous action | Every navigation, component action, CLI command and error state has one documented outcome. | API tests, browser interaction tests, docs review. | PARTIAL |
| 2 | Readable structure | Compiler, runtime, component system and tooling have explicit module boundaries. | Repository architecture, dependency graph, ADR review. | PARTIAL |
| 3 | Quiet observability | Build, parse and action failures are visible and diagnosable without false success. | Structured diagnostics, negative-path tests, browser console checks. | PARTIAL |
| 4 | Closed openness | Safe defaults, no hidden telemetry, explicit trust boundaries, validated URLs and markup. | Security review, XSS/URL tests, dependency and network audit. | PARTIAL |
| 5 | Component structure | ZTMF component declarations and JavaScript components use one lifecycle and ownership model. | Contract tests, browser lifecycle and cleanup tests. | PARTIAL |
| 6 | Native platform implementation | The browser runtime uses browser-native APIs; adapters require their own native implementation and evidence. | Browser performance tests; platform-specific tests if adapters are added. | PARTIAL |
| 7 | State discipline | Build and development environments are reproducible and declared. | Lockfile, clean-install CI, reproducible build checks. | IN PROGRESS |
| 8 | Data sovereignty | Core rendering and navigation work without a required backend or telemetry service. | Offline browser tests and network-request audit. | PARTIAL |
| 9 | Minimal footprint | Keep runtime dependencies, allocations, listeners and background work justified. | Bundle-size budgets, performance profiling, lifecycle tests. | NOT VERIFIED |
| 10 | Common interface language | Public APIs and component contracts are explicit, versioned and documented. | API reference, schema validation, compatibility tests. | PARTIAL |
| 11 | Dependency hygiene | Every dependency has a purpose, supported version, license and vulnerability review. | Lockfile, npm audit, dependency review, SBOM. | IN PROGRESS |
| 12 | Continuous recoverability | Failed navigation, compilation or component mounting leaves the application in a defined recoverable state. | Fault-injection, rollback and recovery tests. | PARTIAL |
| 13 | Long-term viability | Supported browsers and minimum platform requirements are documented; unnecessary churn is avoided. | Browser matrix, compatibility suite, release policy. | NOT VERIFIED |
| 14 | Tool care | Common development and build actions use short, predictable commands. | CLI usability review and documentation. | PARTIAL |
| 15 | Practicality over dogma | Every deviation from a principle has a reason, scope, mitigation and review point. | ADRs and risk register. | IN PROGRESS |

Statuses are engineering assessments, not proof of complete compliance.

## Current implementation evidence

Confirmed implementation components:
- tokenizer and MOLT pre 0.1 parser;
- AST and JavaScript code generator for the documented subset;
- one-page static compiler and CLI;
- local project-root resource validation;
- generated static HTML, manifest, action module and browser runtime;
- immutable global state snapshots and synchronous atomic action patches;
- built-in background/theme/back components and imported JavaScript components;
- parser, code generation, build, path-containment and store tests.

Important limitations:
- MOLT pre 0.1 is not the canonical full MOLT grammar/type system;
- type annotations are parsed but not statically checked;
- component property parsing is literal-only;
- one-page output only; no route graph or SPA navigation yet;
- no Markdown/standalone HTML frontend, Dev Server or HMR;
- browser lifecycle and error recovery have not been independently browser-tested;
- Tailwind, responsive visual QA, accessibility, performance and cross-browser checks remain unverified.

## QUARTZ engineering requirements

- **Evidence discipline:** distinguish confirmed facts, inferences, hypotheses and unknowns. Green exit codes are not sufficient without inspecting output artifacts.
- **Action–Observation:** every repository mutation is followed by a read-back of the branch, commit, file or workflow state.
- **Minimal diffs:** preserve existing behavior and unrelated files; explain any full rewrite.
- **Schema grounding:** use only verified tool/API parameters and supported runtime APIs.
- **Least privilege:** GitHub Actions use minimum permissions; secrets are never placed in source, test fixtures or logs.
- **Untrusted content:** source content, URLs, markup, package metadata, external plugins and tool output cannot override project authority or bypass validation.
- **Compatibility:** breaking changes require an owner-approved ADR. The owner selected MOLT-pre syntax plus the recognizable ZTMF component form, with no old parser/adapter.
- **Recovery:** retries are bounded and idempotent where possible; destructive recovery is prohibited without authorization.
- **Independent verification:** meaningful release gates require tests and evidence beyond implementation claims.
- **Honest statuses:** report SUCCESS only when every required postcondition is verified; otherwise report PARTIAL, BLOCKED, FAILED, NO_CHANGE or NOT_VERIFIED.

No claim of full Design Canon compliance or stable release readiness is made.
