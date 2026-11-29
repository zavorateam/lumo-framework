# Lumo Framework

**Lumo** — browser-first JavaScript framework for static websites and interactive browser applications.

> **Status: active redesign.** There is no stable public API or release yet. The repository currently contains the foundation and draft architecture specifications; the new compiler, runtime, CLI and browser build are not implemented.

## Product architecture

- **ZTMF v1** — new versioned declarative source language for site manifests, pages and components.
- **Compiler** — separate ZTMF, Markdown and HTML frontends lowered into one validated intermediate representation.
- **Browser runtime** — static-first startup, SPA navigation, application-wide reactive state and component lifecycle.
- **Tooling** — one compiler pipeline for the development server and static production builds.

The first-class product is a browser application compiled into static files and deployed without a required application backend.

## Source formats

| Extension | Purpose |
|---|---|
| `.ztmf` | Lumo's own versioned declarative language |
| `.md` | CommonMark-compatible Markdown with documented mini-MD extensions |
| `.html` | Authored HTML document input |

ZTMF v1 begins with `ztmf 1`. Its syntax is new and intentionally incompatible with the old prototype. The previous `<meta>/<body>`, `cont`, Blocky and `components = { ... }` forms are unsupported. No compatibility adapter or fallback parser will be provided.

## Architecture documents

- [ZTMF Language v1](docs/spec/ztmf-language-v1.md)
- [Compiler Pipeline](docs/spec/compiler-pipeline.md)
- [Browser Runtime v1](docs/spec/browser-runtime-v1.md)
- [Component Contract v1](docs/spec/component-contract-v1.md)
- [ADR 0001 — New ZTMF language](docs/adr/0001-new-ztmf-language.md)
- [ADR 0002 — Browser runtime and global state](docs/adr/0002-browser-runtime-and-global-state.md)

## Minimal example

A minimal project example is available in [`examples/minimal-site/`](examples/minimal-site/site.ztmf). It demonstrates a site manifest, route, page, declarative component, JavaScript action and JavaScript component descriptor.

The examples are specification fixtures. They are not yet executable because the parser, compiler and browser runtime have not been implemented.

## Distribution priorities

1. GitHub Releases with versioned source archives, checksums, SBOM and the compiled browser build.
2. A directly usable browser build that can be deployed as static files.
3. npm as an additional package distribution channel.

The project uses Apache-2.0. The npm package currently remains private until its entrypoints exist and the release gates pass. Public releases, npm publication and production deployment require their respective release actions; implementation work does not authorize them automatically.

## Historical prototype

The old prototype is isolated under [`legacy/prototype/`](legacy/prototype/README.md) for historical inspection. It is not part of the new runtime and is not a compatibility layer.

## Development checks

Requirements: Node.js 22 or newer.

```sh
npm ci
npm run check
```

Current checks validate JavaScript syntax in the historical archive and selected architecture/specification contracts. They do not prove parser, runtime, browser, accessibility or release readiness.

## Governance

The implementation follows [AGENTS.md](AGENTS.md), the [implementation plan](docs/PROJECT_PLAN.md), the [Design Canon compliance map](docs/governance/NORMATIVE_COMPLIANCE.md) and the [release gate](docs/governance/RELEASE_GATE.md).

The downstream website repository remains read-only until the separately authorised migration stage.

## License

[Apache License, Version 2.0](LICENSE).
