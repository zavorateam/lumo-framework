# Lumo Framework

**Lumo** — browser-first JavaScript framework for static websites and interactive browser applications.

> **Status: active redesign.** There is no stable public API or release yet. The repository currently contains the foundation and architecture specifications; the new compiler, runtime, CLI and browser build are not implemented.

## Product direction

Lumo is being rebuilt around four independently specified parts:

- **ZTMF v1** — a versioned declarative source language for site manifests, pages and components.
- **Compiler** — separate ZTMF, Markdown and HTML frontends that lower into one validated intermediate representation.
- **Browser runtime** — deterministic routing, centralized reactive state and a shared component lifecycle.
- **Tooling** — one compiler pipeline for the development server and static production builds.

The first-class product is a browser application that can be compiled to static files and deployed without a required application backend.

## Source formats

| Extension | Purpose |
|---|---|
| `.ztmf` | Lumo's own versioned declarative language |
| `.md` | CommonMark-compatible Markdown with documented mini-MD extensions |
| `.html` | Authored HTML document input |

ZTMF v1 begins with `ztmf 1`. Its syntax is new and intentionally incompatible with the old prototype. The previous `<meta>/<body>`, `cont`, Blocky and `components = { ... }` forms are unsupported. No compatibility adapter or fallback parser will be provided.

See:
- [ZTMF Language v1](docs/spec/ztmf-language-v1.md)
- [Compiler Pipeline](docs/spec/compiler-pipeline.md)
- [ADR 0001 — New ZTMF language](docs/adr/0001-new-ztmf-language.md)

## Distribution priorities

1. GitHub Releases with versioned source archives, checksums, SBOM and the compiled browser build.
2. A directly usable browser build that can be deployed as static files.
3. npm as an additional package distribution channel.

The Apache-2.0 license is selected. npm publication and public releases remain gated on implementation, release checks and an explicit release action. The npm package currently remains private so an incomplete package cannot be published accidentally.

## Repository status

The old prototype is isolated under [`legacy/prototype/`](legacy/prototype/README.md) for historical reference. It is not part of the new runtime or a compatibility layer.

The new compiler, browser runtime, component system, Dev Server, CLI and production build are still pending implementation. The specifications are drafts for owner review and must not be mistaken for implemented behavior.

## Development checks

Requirements: Node.js 22 or newer.

```sh
npm ci
npm run check
```

Current checks validate the repository's JavaScript syntax and architectural specification contracts. They do not prove parser, runtime, browser, accessibility or release readiness.

## Governance

The implementation follows [AGENTS.md](AGENTS.md), the [implementation plan](docs/PROJECT_PLAN.md), the [Design Canon compliance map](docs/governance/NORMATIVE_COMPLIANCE.md) and the [release gate](docs/governance/RELEASE_GATE.md).

The downstream website repository remains read-only until the separately authorised migration stage.

## License

[Apache License, Version 2.0](LICENSE).
