# Lumo Framework

**Lumo** — browser-first JavaScript framework and static-site compiler.

> **Current state: MOLT pre 0.1 implementation.** This branch contains an executable preliminary language parser, JavaScript code generator, static one-page compiler, CLI and browser runtime. It is not a stable MOLT language release or a production-ready multi-route framework.

## Source language

A .ztmf file is a web-oriented pre-form of the user's MOLT programming language. It combines MOLT-like declarations and typed programming constructs with the recognizable ZTMF HTML content and component declaration:

~~~molt
molt 0.1

use component bg, theme, back
use component Badge from "./components/badge.js"

meta {
  title = "My MOLT page"
  lang = "en"
}

let count: u32 = 0

fn increment(state: State, payload: any) -> Patch {
  return { count: state.count + 1 }
}

body {
  cont {
    <main>
      <output data-molt-state="count">0</output>
      <button data-molt-action="increment">+</button>
      <div data-molt-component="Badge"></div>
    </main>
  }

  components = bg {color: "var(--page-bg)"}, theme {bottom-right}, back {bottom-left, "/"}
}
~~~

MOLT constructs in this preliminary implementation include let, fn, task, struct, enum, match, if, while, loop, await, typed parameters, expressions and numeric unit literals such as 500.ms.

The ZTMF component list deliberately retains the shape "components = name { ... }, ...". The content area retains "cont { ... }" for authored HTML. The previous meta/body source format and Blocky parser are not runtime compatibility modes. No compatibility adapter or fallback parser is provided for those legacy formats.

See the MOLT pre 0.1 source specification in docs/spec/molt-pre-ztmf-v0.1.md and ADR 0003 in docs/adr/0003-molt-pre-source-language.md.

## Quick start

Requirements: Node.js 22 or newer.

~~~sh
npm ci
npm run check
npm run molt:check
npm run molt:build
~~~

Or use the CLI directly:

~~~sh
node src/cli.mjs check examples/molt-pre/site.ztmf
node src/cli.mjs build examples/molt-pre/site.ztmf --out dist
~~~

The build creates a static browser site in dist/:
- index.html
- _lumo/manifest.json
- _lumo/actions.mjs
- _lumo/runtime.js
- copied CSS, favicon and imported JavaScript components

Open the output through a static HTTP server. The compiler does not need an application backend.

## Runtime model

The browser runtime provides one application-wide state store, immutable snapshots, synchronous action reducers, atomically validated patches, DOM state bindings and event delegation. The built-in component names are bg, theme and back. JavaScript components use a versioned descriptor and explicit lifecycle cleanup.

Dynamic state values are inserted with textContent. Imported JavaScript component modules are trusted project code and are not sandboxed. The authored HTML inside cont is also trusted project source; it is not sanitized.

## Current implementation limits

MOLT pre 0.1 is intentionally a small compiler slice:
- one source file produces one static page;
- the compiler supports the documented MOLT subset, not the complete canonical MOLT language;
- declared types are parsed but not statically checked;
- struct and enum lowering is preliminary;
- component property blocks support simple literal key/value pairs, not arbitrary MOLT expressions;
- module imports other than JavaScript component modules are not linked;
- no multi-route router, Dev Server, HMR, Markdown frontend, standalone HTML frontend or incremental compilation yet;
- no browser automation, accessibility audit, Tailwind visual suite or cross-browser release suite yet.

The complete MOLT grammar and semantics must be aligned with the canonical MOLT project specification before calling this syntax stable.

## Distribution

1. GitHub Releases and a compiled browser build are the primary channels.
2. npm is also intended.

The project is licensed under Apache-2.0. The package remains private while the compiler/runtime API is being completed. No release, npm publication, production deployment or downstream website migration is performed automatically by a successful CI run.

## Repository scope

The historical prototype is preserved under legacy/prototype/ only for inspection. It is not part of the new runtime and is not imported by it.

The downstream repository zavorateam/zavorateam.github.io remains read-only until Lumo is implemented and explicitly accepted for migration.

## Engineering governance

See AGENTS.md, the implementation plan, the Design Canon compliance map and the release gate.

## License

Apache License, Version 2.0.
