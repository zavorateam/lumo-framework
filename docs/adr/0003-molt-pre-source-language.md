# ADR 0003 — MOLT pre as the ZTMF source language

- Status: owner-directed design decision; implementation is preliminary
- Date: 2026-11-29
- Scope: .ztmf source language, parser, compiler and browser runtime

## Context

The earlier standalone ZTMF v1 proposal looked like a separate configuration/template DSL. The project owner rejected that direction. The intended source language is a web-oriented preliminary form of the owner's MOLT programming language, with the recognizable existing ZTMF component declaration shape retained.

The old implementation established a component list such as:

~~~text
components = bg {color: var(--page-bg)}, theme {bottom-right}, back {bottom-left, index.html}
~~~

It also used a cont block to hold HTML content. These are useful ZTMF surface conventions, but the old parser and the unversioned meta/body document format are not a stable grammar.

A separate canonical MOLT language specification was not present in the repository or available project notes at the time of this implementation. A note in the user's project archive confirms the existence of constructs including let, fn, struct, enum, match, task, await and numeric unit suffixes. The exact canonical MOLT grammar and static semantics therefore remain an external dependency for final language conformance.

## Decision

1. A .ztmf file is a web-oriented source unit written in a constrained preliminary form of MOLT.
2. The current source declaration is exactly <!DOCTYPE ztmf 1.0>. ZTMF 1.0 versions the web source contract; the programming layer is a preliminary subset of MOLT.
3. MOLT declarations and expressions occupy the top level and function/task bodies.
4. The web content layer retains cont { authored HTML }.
5. The existing component list form components = name { properties }, ... is retained.
6. JavaScript components are imported explicitly with use component Name from "local-module.js".
7. The old <meta>/<body> file wrapper, old Blocky parser and old window.Lumo global are not part of the new source/runtime contract.
8. No legacy parser, syntax adapter, fallback mode or implicit migration is implemented.
9. The old prototype remains under legacy/prototype only as historical material.
10. The executable parser implements only a preliminary MOLT subset; it does not declare all of MOLT's syntax, types, ownership model or runtime semantics finalized.
11. Component props accept the implemented MOLT expression subset, evaluate against the current state snapshot and may update mounted components through the optional update(props, context) lifecycle method.
12. Tasks remain async functions with a cooperative runtime context. The app exposes direct function invocation, managed task start/stop, concurrency policies and a replaceable scheduler; no single coroutine policy is imposed by the language.
13. The existing body { cont { ... } components = ... } structure remains part of the ZTMF authoring contract.
14. The canonical MOLT specification remains authoritative. When it is available, the pre-compiler must be reconciled against it rather than silently redefining MOLT.

## Consequences

- A .ztmf page can contain state, functions, tasks and types alongside authored HTML and ZTMF components.
- MOLT syntax can grow with the main language rather than accumulating a separate template DSL.
- The initial compiler can generate JavaScript modules and static HTML without requiring a backend.
- Type annotations are parsed but not statically checked in the current version.
- Component property blocks support the implemented MOLT expression subset and are re-evaluated against state snapshots; full canonical expression/type conformance remains outstanding.
- The static compiler currently generates one page and does not yet support the complete planned route, Markdown and HTML frontend model.
- The language syntax must not be called stable until compared with the canonical MOLT specification and reviewed by the owner.

## Rejected alternatives

- A completely independent ZTMF DSL with a new unrelated grammar.
- Keeping the old unversioned meta/body parser and Blocky fallback.
- A temporary adapter that accepts both old ZTMF and new MOLT-pre syntax.
- Rewriting all content into JSX or requiring a separate template language.
