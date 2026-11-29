# MOLT pre 0.1 — ZTMF source format

- Status: implementation draft; executable parser/compiler exists
- Source extension: .ztmf
- Language family: MOLT
- Web/component layer: ZTMF
- Compiler package version: 0.1.0-pre

MOLT pre is not a second, independent template DSL. A .ztmf file is a web-oriented pre-form of the user's MOLT programming language, implemented here as a constrained preliminary subset. The language declarations, types, expressions, functions and tasks are the MOLT layer. The body and component tail preserve the recognizable ZTMF authoring model.

The grammar below is an initial implementation subset. It does not claim to be the complete or canonical MOLT language specification. Types are parsed and retained in the AST, but static type checking is not implemented yet.

## 1. Complete source example

~~~molt
molt 0.1

use component bg, theme, back
use component Badge from "./components/badge.js"

meta {
  title = "MOLT pre 0.1 — Lumo"
  lang = "ru"
  description = "Предварительный синтаксис MOLT для браузерного проекта."
  style = "./styles.css"
}

let count: u32 = 0

fn increment(state: State, payload: any) -> Patch {
  return { count: state.count + 1 }
}

task heartbeat(pin: Pin) {
  loop {
    pin.toggle()
    await delay(500.ms)
  }
}

struct Point {
  x: f32,
  y: f32
}

enum Theme {
  light,
  dark
}

body {
  cont {
    <main>
      <h1>MOLT pre + ZTMF components</h1>
      <output data-molt-state="count">0</output>
      <button data-molt-action="increment">+</button>
      <div data-molt-component="Badge"></div>
    </main>
  }

  components = bg {color: "var(--page-bg)"},
               theme {bottom-right},
               back {bottom-left, "/"},
               Badge {label: "Counter"}
}
~~~

## 2. Source structure

A file begins with exactly one format declaration:

~~~molt
molt 0.1
~~~

The supported top-level declarations, in any order before the required body, are:

| Declaration | Purpose |
|---|---|
| use | Import a component module or name a built-in component |
| meta | Page metadata and local resource references |
| let | Initial application-wide state |
| fn | Synchronous function/action |
| task | Asynchronous task function |
| struct | Named record shape |
| enum | Named set of variants |
| body | HTML content and ZTMF component declarations |

Exactly one body block is required. Duplicate state names and duplicate metadata keys are errors.

## 3. MOLT layer

### 3.1 State

Global state uses typed let declarations:

~~~molt
let count: u32 = 0
let title: string = "Counter"
let enabled: bool = true
let settings: Settings = { compact: false }
~~~

Initial state must be a literal tree made from null, booleans, finite numbers, strings, arrays, objects and unit values. State initializers cannot call functions or reference another state variable in pre 0.1.

The declared type is retained in the AST, but pre 0.1 does not perform compile-time type checking. The browser store validates JSON-compatible runtime values and only permits actions to patch keys declared by the initial state.

### 3.2 Functions and actions

Function declarations use fn, typed parameters and an optional result type:

~~~molt
fn increment(state: State, payload: any) -> Patch {
  return { count: state.count + 1 }
}
~~~

Functions are emitted as named ES module exports in _lumo/actions.mjs. A browser action receives the immutable application-state snapshot as its first argument, a JSON-compatible payload as its second argument and an optional context as its third argument.

A function used as a UI action must be synchronous and return either null or a plain object patch. The runtime validates the entire patch before committing it. A patch can replace only top-level state keys declared by let. Nested values are replaced as a whole; implicit deep merge is not performed.

The compiler does not yet prove function purity or types. Runtime checks enforce synchronous execution and patch shape.

### 3.3 Tasks and time units

task declarations are emitted as async named exports. Pre 0.1 supplies delay(duration) and time-unit literals:

~~~molt
task heartbeat(pin: Pin) {
  loop {
    pin.toggle()
    await delay(500.ms)
  }
}
~~~

The initial time units are ns, us, ms, s, min and h. delay converts them to milliseconds. Other physical units such as volts may be lexed and represented, but are not given conversion or dimensional-analysis semantics in this compiler version.

Tasks are not automatically scheduled or run. Application code or a later runtime task API must invoke them explicitly.

### 3.4 Struct and enum

struct declarations retain named fields and types in the AST. The current JavaScript backend emits a frozen object whose named fields are initialized to null.

enum declarations retain named variants. The current backend emits a frozen object mapping each variant to its string name. Payload-carrying variants are parsed but do not yet have runtime constructors.

These are preliminary lowering rules, not a finished MOLT type system.

### 3.5 Expressions and statements

Implemented expression forms:
- string, number, boolean, null and unit literals;
- identifiers and static member access;
- arrays and object literals;
- function calls;
- unary !, + and -;
- arithmetic, comparison, equality and boolean binary operators;
- assignment and compound assignment;
- ternary conditional expressions;
- match expressions with literal, named-variant and wildcard patterns.

Implemented statements:
- local let;
- return;
- expression statement;
- if / else;
- while;
- loop;
- await;
- break and continue.

Unsupported MOLT features are hard parse errors rather than silently ignored text. Generics, traits, pattern destructuring, modules with arbitrary import syntax, ownership/borrowing, async reducers and complete static type checking are not implemented by pre 0.1.

## 4. Imports

Built-in components can be named without a source path:

~~~molt
use component bg, theme, back
~~~

A JavaScript component is imported with an explicit project-relative module path:

~~~molt
use component Badge from "./components/badge.js"
~~~

The imported module must export a default component descriptor implementing apiVersion 1 and create(context). The compiler copies the module into the output tree and records it in the runtime manifest. JavaScript component modules are trusted project code and are not sandboxed.

Module imports other than component modules are parsed as declarations but are not yet linked or bundled by the current compiler.

## 5. ZTMF component layer

The existing ZTMF component declaration shape is preserved. The component declaration list has the form `components = name { ... }, name { ... }`; each entry uses an identifier and a brace-delimited props block:

~~~molt
components = bg {color: "var(--page-bg)"},
             theme {bottom-right},
             back {bottom-left, "/"}
~~~

Each component has a name and a brace-delimited property source. Commas separate components. The compiler stores the property text and the browser runtime interprets the initial built-in properties.

Built-in component behavior in pre 0.1:
- bg: adds a fixed background layer and accepts color or background properties;
- theme: adds a light/dark theme toggle;
- back: adds a back button with a fallback destination.

JavaScript components use the same component contract and are loaded from explicit use component imports. The current property parser supports simple comma-separated key/value pairs and literal string, number, boolean and null values. Arbitrary MOLT expressions in component properties are not implemented yet.

## 6. Content layer

The content body uses cont to hold ordinary authored HTML:

~~~molt
body {
  cont {
    <main>
      <h1>Hello</h1>
    </main>
  }
}
~~~

The compiler preserves the content of cont as authored HTML. This is a trusted-source boundary: only project-owned source files should be compiled. Raw HTML is not sanitized and must not be populated with untrusted remote data.

Within the content, these runtime attributes are recognized:
- data-molt-state="path": render a state value as textContent;
- data-molt-action="function": dispatch the named synchronous action;
- data-molt-event="change|submit|click": choose the DOM event; default is click;
- data-molt-payload="{...}": optional JSON payload passed to the action;
- data-molt-component="Name": component mount point for an imported JavaScript component.

Dynamic state values are written through textContent. The runtime does not compile source strings or use eval/Function.

## 7. Metadata and assets

The meta block supports:
- title: document title;
- lang: document language;
- description: description meta tag;
- style: comma-separated local CSS file paths;
- icon: local favicon path.

Asset paths are resolved relative to the source file. Symlinks and path traversal that escape the project root are rejected. External resource URLs are not accepted by the compiler in pre 0.1.

## 8. Build output

Command:

~~~sh
npx lumo check examples/molt-pre/site.ztmf
npx lumo build examples/molt-pre/site.ztmf --out dist
~~~

The current compiler builds one static page. It emits:
- index.html;
- _lumo/manifest.json;
- _lumo/actions.mjs;
- _lumo/runtime.js;
- copied local CSS, favicon and imported component modules.

The browser runtime hydrates the global state bindings, delegates action events and mounts components. No server, SSR engine or telemetry endpoint is required.

## 9. Current implementation boundary

Implemented and tested in this branch:
- tokenizer and parser for the documented MOLT pre declaration subset;
- AST representation for state, functions, tasks, structs, enums and body/component declarations;
- JavaScript generation for the implemented expression and statement subset;
- static one-page compiler and CLI;
- local asset copying and project-root containment checks;
- browser store, declarative state/action bindings and built-in/JavaScript component mounting.

Not yet implemented:
- full canonical MOLT grammar/type system;
- multi-route site manifest and SPA router;
- Markdown and standalone HTML frontends;
- declarative ZTMF component-file frontend;
- MOLT expression evaluation in component property blocks;
- Dev Server, HMR, source maps and incremental compilation;
- Tailwind v4 integration/visual testing and cross-browser QA;
- browser automation and accessibility suite;
- production-grade component update/hydration reconciliation;
- compiled browser build attached to GitHub Releases and npm publication.

The compiler version is a preliminary implementation, not a stable MOLT language release. Future changes that break the agreed MOLT surface syntax require a versioned design decision.
