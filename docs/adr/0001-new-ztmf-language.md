# ADR 0001 — New ZTMF language without legacy compatibility

- **Status:** Accepted by owner; specification draft pending review
- **Date:** 2026-11-29
- **Decision owner:** project owner
- **Scope:** source language, compiler frontends and migration boundary

## Context

The repository contains a small, unversioned prototype parser and a format documented through examples rather than a complete grammar. Its two content parsers, metadata syntax, component declarations and browser API were never established as a stable language contract. The project has one known downstream consumer under the same owner's control; that consumer is scheduled for a separate migration after the new framework is implemented and accepted.

Preserving the old syntax would constrain the new parser and create a compatibility surface that the project does not need.

## Decision

1. ZTMF becomes a new, explicitly versioned language. Version 1 sources begin with `ztmf 1`.
2. The old `<meta>/<body>`, `cont { ... }`, Blocky parser, `components = { ... }` declaration and old global `window.Lumo` API are **not** part of the new language or runtime contract.
3. No legacy parser, compatibility mode, syntax adapter, implicit converter or dual-parser fallback will be implemented.
4. Existing prototype files are retained only as historical reference under `legacy/prototype/`; they are not shipped as the new framework and must not be imported by compiler or runtime modules.
5. The new compiler has separate frontends for ZTMF v1, Markdown and HTML. Markdown/HTML support is not a compatibility layer for the old ZTMF format.
6. Existing downstream `.ztmf` files will be rewritten in the new syntax during the later, separately authorised website migration. That repository remains read-only until then.
7. Breaking changes within the new format are governed by its explicit version and release policy. A future incompatible grammar requires a new major format version or a separately approved migration.

## Consequences

- The new grammar can be designed around a typed AST, deterministic compilation and explicit trust boundaries.
- The old examples are historical material and cannot be used to infer syntax in ZTMF v1.
- The website's old format may remain incompatible until the downstream migration. No temporary adapter will be supplied.
- The new language and runtime specifications must be reviewed before parser/runtime implementation is treated as committed API.

## Rejected alternatives

- **Keep legacy syntax:** rejected because the old grammar is ambiguous and undocumented as a complete language.
- **Temporary compatibility adapter:** rejected by the project owner because there is one known consumer and it can be migrated later.
- **Use Markdown alone as ZTMF:** rejected because Markdown is a separate supported input format, not a replacement name for the framework's own language.
