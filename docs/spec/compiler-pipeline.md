# Compiler Pipeline — Architecture Specification

- **Status:** Draft for owner review; architecture only, not implemented
- **Target:** deterministic static browser output with a browser runtime
- **Pipeline rule:** development and production use the same compiler core

## 1. Responsibilities

The compiler transforms project sources into a validated intermediate representation (IR), then into static browser assets. It is separate from the browser runtime and CLI.

The compiler MUST NOT:
- depend on the browser DOM for parsing ZTMF;
- execute application expressions or imported project code during compilation;
- evaluate arbitrary JavaScript embedded in ZTMF;
- silently recover by trying an older ZTMF parser;
- fetch arbitrary remote resources during a normal build;
- write outside the configured output directory.

## 2. Frontends

The source loader selects a frontend by explicit file type:

| Input | Frontend | Output |
|---|---|---|
| `.ztmf` | ZTMF v1 lexer, parser and semantic validator | Typed page/site/component AST |
| `.md` | Markdown parser plus the documented mini-MD extensions | Markdown AST mapped to shared nodes |
| `.html` | HTML5-compatible parser and trusted-source validator | HTML AST mapped to shared nodes |

Unknown extensions fail with a diagnostic. File contents are never guessed from their first characters. A source may not be parsed by more than one frontend.

## 3. Pipeline

```mermaid
flowchart TD
  A[Project entry and source inventory] --> B[Resolve source files]
  B --> C{Source type}
  C -->|.ztmf| D[ZTMF lexer and parser]
  C -->|.md| E[Markdown frontend]
  C -->|.html| F[HTML frontend]
  D --> G[Typed source AST]
  E --> G
  F --> G
  G --> H[Semantic validation]
  H --> I[Resolve imports, routes and assets]
  I --> J[Lower to normalized IR]
  J --> K[Static HTML generation]
  J --> L[Runtime and component manifest]
  I --> M[Copy and fingerprint static assets]
  K --> N[Output assembly]
  L --> N
  M --> N
  N --> O[Validate output and emit diagnostics]
```

Every edge is deterministic for the same source tree, configuration, compiler version and declared dependency graph. Filesystem enumeration order, locale and wall-clock time MUST NOT change output.

## 4. AST and normalized IR

The frontend AST preserves source syntax and source spans. The normalized IR is frontend-independent and contains:

- a versioned site manifest;
- canonical route records and route parameters;
- page metadata;
- semantic element nodes;
- text nodes;
- expression/binding nodes;
- declarative and JavaScript component references;
- typed props and slot trees;
- global initial-state data;
- event-to-action references;
- local asset references and trust classification.

IR node kinds in v1 are `element`, `text`, `expression`, `component`, `fragment` and `trusted-html`. A `trusted-html` node can originate only from an authored HTML source file; ZTMF and Markdown cannot construct one. Each node carries a stable source identifier and source span for diagnostics. Internal IDs are deterministic and are not public identity guarantees.

The IR schema itself is versioned independently from the ZTMF file format. The compiler MUST reject unsupported IR versions rather than silently reinterpret them.

## 5. Semantic and resource validation

Before code generation, the compiler validates:
- exactly one site manifest and all route sources;
- route uniqueness, route parameter consistency and navigation targets;
- component imports, prop schemas and required properties;
- action module exports and event names;
- expression types and allowed roots;
- HTML elements/attributes and void-element children;
- URL schemes, local path containment and asset existence;
- CSS import paths and duplicate/conflicting metadata.

All validation happens before output is committed. A failed build MUST leave the previous successful output intact or preserve it through an atomic staging-and-swap strategy.

## 6. Static output

Production output is a self-contained static site directory. It includes:
- pre-rendered HTML for each declared route;
- a versioned route/runtime manifest;
- the browser runtime and required component modules;
- fingerprinted local assets and CSS;
- source maps only when enabled by build configuration;
- license and third-party notices needed by the selected distribution.

The first response for a route is static HTML. The runtime enhances supported interactions and same-origin navigation in the browser. The architecture does **not** assume server-side rendering or a mandatory server.

The browser artifact is a first-class release output alongside source archives. GitHub Releases and a directly usable browser build are the primary distribution channels; npm is an additional distribution channel. The package and browser build must reference the same compiler/runtime version and be assembled from the same tagged source.

## 7. Development server

The Dev Server is an adapter around the same compiler core and normalized IR used by production builds. It may add file watching, incremental invalidation, error overlays and HMR, but MUST NOT implement an independent parser or alternate renderer.

The Dev Server serves generated static output and runtime modules over localhost. It does not require the application to have a backend. HMR is a later tooling feature; its invalidation boundaries and state-preservation rules are specified separately before implementation.

## 8. Determinism and recovery

- Build output is assembled in a temporary staging directory.
- A complete successful build is promoted atomically to the configured output directory.
- Failed builds do not delete the previous good build.
- Asset names are content-derived or otherwise deterministic.
- The output manifest records source/compiler/runtime versions and asset hashes.
- Build diagnostics are structured and stable.
- Repeating a build without source/configuration changes produces byte-identical output, excluding explicitly designated non-deterministic metadata (none is allowed in v1).

## 9. Test requirements

Before the compiler is release-ready, it requires:
- golden fixtures for each frontend;
- parser AST snapshots and malformed-input cases;
- semantic validation tests;
- path traversal and URL-scheme adversarial tests;
- import graph, route and asset-resolution tests;
- deterministic double-build tests;
- failure atomicity tests;
- end-to-end output tests in supported browsers.

Static checks over documentation are not a substitute for these tests.
