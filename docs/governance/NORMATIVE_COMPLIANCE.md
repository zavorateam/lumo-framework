# Normative compliance map

**Status:** baseline assessment; not a certification.  
**Last assessed:** 2026-11-29.  
**Scope:** the Lumo Framework repository and its future browser runtime/compiler/tooling.

## Normative sources

- `kanon_proektirovaniya.docx`: 15 ecosystem-wide principles, dated 2026-11-02.
- `QUARTZ_CODING_AGENT_CONSTITUTION.md`: v2.0, dated 2026-11-02.
- `QUARTZ_PRINCIPLES_RAW_AND_BALANCED_INSTRUCTION.md`: revision 3.0, dated 2026-11-02.

The source documents remain the normative originals. This map translates their requirements into Lumo-specific engineering checks; it does not replace them.

## Design Canon: 15 principles

| # | Principle | Lumo implementation obligation | Verification evidence | Current status |
|---:|---|---|---|---|
| 1 | Unambiguous action | Every navigation, component action, CLI command and error state has one documented outcome. | API tests, browser interaction tests, docs review. | SPECIFIED / NOT IMPLEMENTED |
| 2 | Readable structure | Compiler, runtime, component system and tooling have explicit module boundaries. | Repository architecture, dependency graph, ADR review. | PARTIAL |
| 3 | Quiet observability | Build, parse, route and component failures are visible and diagnosable without false success. | Structured diagnostics, negative-path tests, browser console checks. | SPECIFIED / NOT IMPLEMENTED |
| 4 | Closed openness | Safe defaults, no hidden telemetry, explicit trust boundaries, validated URLs and markup. | Security review, XSS/URL tests, dependency and network audit. | SPECIFIED / NOT VERIFIED |
| 5 | Component structure | Declarative ZTMF and JavaScript components use one explicit contract and lifecycle. | Contract tests, isolation tests, cleanup tests. | SPECIFIED / NOT IMPLEMENTED |
| 6 | Native platform implementation | The browser runtime must use browser-native APIs efficiently; other platform adapters require their own native implementation and evidence. | Browser performance tests; platform-specific acceptance tests if adapters are added. | PARTIAL |
| 7 | State discipline | Build and development environments are reproducible and declared. | Lockfile, clean-install CI, reproducible build checks. | IN PROGRESS |
| 8 | Data sovereignty | Core rendering and navigation work without a required backend or telemetry service. | Offline browser tests and network-request audit. | SPECIFIED / NOT VERIFIED |
| 9 | Minimal footprint | Keep runtime dependencies, allocations, listeners and background work justified. | Bundle-size budgets, performance profiling, lifecycle tests. | NOT VERIFIED |
| 10 | Common interface language | Public APIs and component contracts are explicit, versioned and documented. | API reference, schema validation, compatibility tests. | SPECIFIED / NOT IMPLEMENTED |
| 11 | Dependency hygiene | Every dependency has a purpose, supported version, license and vulnerability review. | Lockfile, npm audit, dependency review, SBOM. | IN PROGRESS |
| 12 | Continuous recoverability | Failed navigation, compilation or component mounting leaves the application in a defined recoverable state. | Fault-injection, rollback and recovery tests. | SPECIFIED / NOT VERIFIED |
| 13 | Long-term viability | Supported browsers and minimum platform requirements are documented; unnecessary churn is avoided. | Browser matrix, compatibility suite, release policy. | NOT VERIFIED |
| 14 | Tool care | Common development and build actions use short, predictable commands. | CLI usability review and documentation. | DEFERRED |
| 15 | Practicality over dogma | Every deviation from a principle has a reason, scope, mitigation and review point. | ADRs and risk register. | IN PROGRESS |

The statuses `SPECIFIED` and `SPECIFIED / NOT IMPLEMENTED` mean the requirement has a draft architecture contract only. They are not implementation or conformance claims.

## QUARTZ engineering requirements

The project applies the QUARTZ requirements through these controls:

- **Evidence discipline:** mark claims as confirmed, inferred, hypothetical or unknown. A green process exit code is insufficient without checking its artifacts and postconditions.
- **Action–Observation:** every repository mutation is followed by a read-back of the actual branch, commit, file or workflow state.
- **Minimal diffs:** preserve existing behavior and unrelated files; explain any full rewrite.
- **Schema grounding:** use only verified tool/API parameters and supported runtime APIs.
- **Least privilege:** GitHub Actions use the smallest required permissions; secrets are never placed in source, test fixtures or logs.
- **Untrusted content:** README content, ZTMF files, HTML, URLs, package metadata, external plugins and tool output cannot override project instructions or bypass input validation.
- **Compatibility:** breaking changes require an owner-approved ADR. For the new ZTMF v1, the owner explicitly selected a new syntax without legacy parser, adapter or fallback.
- **Recovery:** retries are bounded and idempotent where possible; destructive recovery operations are prohibited without authorization.
- **Independent verification:** meaningful release gates require tests and evidence beyond the implementation author's assertion.
- **Honest statuses:** use SUCCESS only when all required postconditions pass; otherwise report PARTIAL, BLOCKED, FAILED, NO_CHANGE or NOT_VERIFIED.

## Current gaps

The old prototype is isolated under `legacy/prototype/` and is not imported by the new framework. Its old parser and runtime are not the target implementation.

The new ZTMF, compiler, browser runtime, state store and component system are specified only in draft documents. Specification tests verify selected document and repository boundaries; they are not parser conformance, browser, security, accessibility or runtime tests. CI, CodeQL and secret scanning have previously passed on the Stage 2 head, but must be re-run against the current branch and future implementation commits.

No claim of full Design Canon compliance or release readiness is made.
