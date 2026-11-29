# ZTMF Language v1 — Draft Specification

- **Status:** Draft for owner review; not yet implemented
- **Format identifier:** `ztmf 1`
- **File extension:** `.ztmf`
- **Normative language:** MUST, MUST NOT, SHOULD and MAY have their usual requirement meanings.

This document defines the proposed source contract. It is intentionally independent of the legacy prototype grammar. The parser implementation must be tested against this document and its fixtures; existing legacy code is not an authoritative source.

## 1. Design goals

ZTMF is a structured, readable, declarative source language for pages, sites and declarative components. It must provide:

- a deterministic grammar with explicit versioning;
- semantic HTML output rather than a private visual-element system;
- explicit global state and event-action references;
- statically resolvable components and assets;
- safe expression evaluation without `eval`, `Function` or arbitrary code execution;
- precise source locations for diagnostics;
- one normalized compiler IR shared with the Markdown and HTML frontends.

ZTMF is not HTML, JSX, YAML, JSON, Markdown or a template string language. It does not embed arbitrary JavaScript or raw HTML.

## 2. Document kinds

Every ZTMF file MUST begin with the exact signature `ztmf 1` on its first non-BOM line. The signature is followed by exactly one root document:

| Root | Purpose | Required sections |
|---|---|---|
| `site` | Site manifest, route table, shared imports and global state | `meta`, `routes` |
| `page` | One route's page tree and metadata | `view` |
| `component Name` | A reusable declarative component | `view` |

A project has one site manifest, conventionally `site.ztmf`. Its route table maps canonical URLs to source files. A route source may be ZTMF, Markdown or HTML. The exact CLI entry-file override belongs to the tooling specification.

### 2.1 Site manifest example

```ztmf
ztmf 1

site {
  meta {
    name: "Example"
    language: "en"
    base: "/"
  }

  state {
    counter: 0
    preferences: {
      compact: false
    }
  }

  imports {
    component Counter from "./components/counter.ztmf"
    module actions from "./actions.js"
  }

  routes {
    route "/" from "./pages/home.ztmf"
    route "/guide" from "./pages/guide.md"
    route "/legal" from "./pages/legal.html"
  }

  navigation {
    item "Home" to "/"
    item "Guide" to "/guide"
  }

  styles {
    stylesheet "./styles/site.css"
  }
}
```

The `state`, `imports`, `navigation` and `styles` sections are optional. A route path is unique after canonicalization. The `base` value is an absolute URL path prefix, not an origin.

### 2.2 Page example

```ztmf
ztmf 1

page {
  meta {
    title: "Lumo"
    description: "A browser-first framework"
    language: "en"
  }

  view {
    main(class: ["page", "page-home"]) {
      h1 { "Hello Lumo" }
      p {
        "Clicks: "
        { state.counter }
      }
      button(type: "button", on.click: actions.increment) {
        "Increment"
      }
      Counter(value: state.counter)
    }
  }
}
```

### 2.3 Declarative component example

```ztmf
ztmf 1

component Counter {
  props {
    value: number required
    label: string = "Count"
  }

  view {
    output(class: "counter") {
      { props.label }
      ": "
      { props.value }
    }
  }
}
```

The component file is imported and registered by the site manifest. The identifier after `component` is the exported component name and is case-sensitive.

## 3. Lexical rules

- Source is UTF-8. A single leading UTF-8 BOM MAY be ignored.
- Keywords and identifiers are ASCII and case-sensitive. Identifiers match `[A-Za-z_][A-Za-z0-9_]*`.
- HTML element names are lowercase HTML tag names. Component names begin with an uppercase ASCII letter.
- Property paths use dot-separated identifiers, for example `state.counter`, `actions.increment` and `on.click.prevent`. Event binding paths use the first segment after `on` as the event name and the remaining segments, when present, as modifiers.
- Strings use JSON-compatible double-quoted string syntax. Single-quoted strings and template literals are not part of v1.
- Numbers follow JSON number syntax and MUST be finite.
- Boolean and null literals are `true`, `false` and `null`.
- Arrays and objects use JSON-like syntax. Object keys are identifiers or double-quoted strings; computed keys and spread syntax are forbidden.
- Line comments begin with `//`. Block comments use `/* ... */` and do not nest.
- Newlines separate declarations and sibling nodes. Semicolons are not used in v1.
- Whitespace is insignificant except where it separates tokens or separates sibling nodes.

## 4. Grammar

The following EBNF is normative. Newlines are represented by `NL`; horizontal whitespace by `WS`. The grammar intentionally leaves HTML element/attribute names to a semantic validation table maintained by the implementation.

```ebnf
Source          = BOM? , "ztmf" , WS+ , "1" , NL+ , Document , NL* , EOF ;

Document        = SiteDocument | PageDocument | ComponentDocument ;

SiteDocument    = "site" , Block ;
PageDocument    = "page" , Block ;
ComponentDocument
                = "component" , WS+ , Identifier , Block ;

Block           = "{" , NL* , { Statement , NL+ } , "}" ;

Statement       = MetaSection
                | StateSection
                | ImportsSection
                | RoutesSection
                | NavigationSection
                | StylesSection
                | PropsSection
                | ViewSection
                | RouteDeclaration
                | NavigationItem
                | StylesheetDeclaration
                | ImportDeclaration
                | StateDeclaration
                | PropDeclaration
                | Node ;

MetaSection     = "meta" , Block ;
StateSection    = "state" , Block ;
ImportsSection  = "imports" , Block ;
RoutesSection   = "routes" , Block ;
NavigationSection = "navigation" , Block ;
StylesSection   = "styles" , Block ;
PropsSection    = "props" , Block ;
ViewSection     = "view" , Block ;

RouteDeclaration
                = "route" , WS+ , String , WS+ , "from" , WS+ , String ;
NavigationItem  = "item" , WS+ , String , WS+ , "to" , WS+ , String ;
StylesheetDeclaration
                = "stylesheet" , WS+ , String ;

ImportDeclaration
                = "component" , WS+ , Identifier , WS+ , "from" , WS+ , String
                | "module" , WS+ , Identifier , WS+ , "from" , WS+ , String ;

StateDeclaration
                = Identifier , ":" , Expression ;
PropDeclaration = Identifier , ":" , Type , [ WS+ , "required" ]
                | Identifier , ":" , Type , WS+ , "=" , Literal ;

Node            = ElementNode | ComponentNode | TextNode | ExpressionNode ;
ElementNode     = HtmlTag , [ AttributeList ] , ( ChildBlock | VoidEnd ) ;
ComponentNode   = ComponentName , [ AttributeList ] , [ ChildBlock ] ;
ChildBlock      = "{" , NL* , { Node , NL+ } , "}" ;
VoidEnd         = ;
TextNode        = String ;
ExpressionNode  = "{" , Expression , "}" ;

AttributeList   = "(" , [ Attribute , { "," , WS* , Attribute } , [ "," ] ] , ")" ;
Attribute       = PropertyPath , ":" , Expression ;
PropertyPath    = Identifier , { "." , Identifier } ;

Expression      = Conditional ;
Conditional     = LogicalOr , [ "?" , Expression , ":" , Conditional ] ;
LogicalOr       = LogicalAnd , { "||" , LogicalAnd } ;
LogicalAnd      = Equality , { "&&" , Equality } ;
Equality        = Comparison , { ( "===" | "!==" ) , Comparison } ;
Comparison      = Additive , { ( "<" | "<=" | ">" | ">=" ) , Additive } ;
Additive        = Multiplicative , { ( "+" | "-" ) , Multiplicative } ;
Multiplicative  = Unary , { ( "*" | "/" | "%" ) , Unary } ;
Unary           = [ "!" | "-" | "+" ] , Member
                | Member ;
Member          = Primary , { "." , Identifier } ;
Primary         = Literal | Identifier | Array | Object
                | "(" , Expression , ")" ;
Array           = "[" , [ Expression , { "," , Expression } , [ "," ] ] , "]" ;
Object          = "{" , [ ObjectEntry , { "," , ObjectEntry } , [ "," ] ] , "}" ;
ObjectEntry     = ( Identifier | String ) , ":" , Expression ;

Literal         = String | Number | Boolean | "null" ;
Type            = "string" | "number" | "boolean" | "object" | "array" | "null" ;

Identifier      = Letter , { Letter | Digit | "_" } ;
ComponentName   = UppercaseLetter , { Letter | Digit | "_" } ;
HtmlTag         = LowercaseLetter , { LowercaseLetter | Digit | "-" } ;
String          = JSONString ;
Number          = JSONNumber ;
Boolean         = "true" | "false" ;
```

The grammar is followed by semantic constraints below. The parser MUST reject ambiguous or unsupported constructs; it MUST NOT silently reinterpret malformed input as legacy syntax.

### 4.1 Section constraints

- `site` MUST contain exactly one `meta` section and exactly one `routes` section. It MAY contain one each of `state`, `imports`, `navigation` and `styles`.
- Every route declaration path MUST begin with `/`, contain no query or fragment, and use static segments or named single-segment parameters such as `/users/:userId`. Route parameters cannot be empty, repeated, or named `__proto__`, `prototype` or `constructor`. Wildcards and optional segments are not supported in v1. A route declaration MUST NOT end in a slash unless it is the root route `/`. A route path cannot contain empty interior segments, `.` or `..` segments, or percent-encoded path separators.
- `page` MUST contain exactly one `view` section and MAY contain one `meta` section.
- `component Name` MUST contain exactly one `view` section and MAY contain one `props` section. The `view` MUST contain exactly one non-void HTML root element; nested children may contain multiple nodes.
- Duplicate sections, duplicate identifiers, duplicate routes and unknown section names are errors.
- Declarations are allowed only in their corresponding sections. For example, a `route` declaration outside `routes` is an error.
- A `component` import may reference either a `.ztmf` declarative component source or a JavaScript ES module implementing the Component Contract v1 descriptor. A `module` import references a JavaScript ES module that exports application actions or other statically declared module functions. JavaScript imports are trusted project code and are not sandboxed.
- The site manifest defines the only application-wide reactive state. Pages and components MUST NOT declare independent reactive stores.

### 4.2 Expression scope and evaluation

Expressions are interpreted from a compiler-produced expression tree; they are never evaluated as JavaScript source.

The allowed roots are:
- `state`: read-only view of the site's global state;
- `props`: read-only props in the current component;
- `route`: read-only route data, including path parameters, query values and hash;
- imported names: a component reference or a module namespace declared in the site's `imports`.

Expressions MAY use literals, arrays, objects, static property access, parentheses, unary operators, arithmetic, strict equality, comparisons, logical operators and a conditional expression. Function calls, assignments, constructors, computed property access, optional chaining, dynamic imports, `this`, global objects, regular expressions, bitwise operators and arbitrary JavaScript syntax are forbidden.

The property names `__proto__`, `prototype` and `constructor` are forbidden in source objects and property paths. Evaluation MUST use own data properties only; getters and prototype traversal are not allowed.

A property path resolving to an exported function is valid only as the value of an `on.<event>` attribute. Such a reference is an action handler, not a callable expression. The event name and optional modifiers are validated against either the native DOM event registry or the imported component's declared event schema.

### 4.3 Attributes and nodes

- Native elements MUST be selected from a versioned HTML element/attribute allowlist. Unknown native elements are errors unless represented as an explicitly imported component.
- Native attributes are validated against the element's attribute schema. `class` accepts a string or an array of strings.
- Native `on.<event>` attributes MUST reference an exported action function from an imported module. Component `on.<event>` attributes MUST reference an exported action function and the event MUST be declared by the component descriptor.
- V1 supports the modifiers `.prevent`, `.stop`, `.once` and `.self` after the event name. Duplicate or unsupported modifiers are errors. `.prevent` is valid only for cancelable native DOM events; `.stop` and `.self` apply only to native DOM events; `.once` may apply to native or declared component events. Modifier meaning is defined by the browser runtime specification.
- Component attributes are props and MUST match the imported component's declared prop schema. Unknown props, missing required props and invalid types are errors.
- Component children are a default slot. Named slots are reserved for a later format revision.
- Void HTML elements MUST NOT have child blocks. Non-void elements MUST have a child block, even when empty.
- A bare string creates a text node. `{ expression }` creates a reactive text/value binding.
- Raw HTML, `script` nodes, inline event-handler attributes and arbitrary `style` strings are not expressible in ZTMF. Use ordinary local CSS files and statically imported JavaScript modules.

### 4.4 State and action values

The site `state` section accepts JSON-compatible literal values only: null, booleans, finite numbers, strings, arrays and plain objects recursively composed from those literals. State initializers MUST NOT reference imports, state variables, route data or expressions with operators. Functions, symbols, BigInt, DOM nodes, cyclic objects, accessors and class instances are not state values.

A site manifest is the only place where initial application state is declared. A route transition does not create a new state scope. Runtime action behavior and patch semantics are defined in the browser runtime specification.

State is read-only during expression evaluation. A JavaScript action receives an immutable state snapshot and returns a validated patch; it never receives a mutable reference to the store. A patch is committed atomically. The exact action execution context is specified in the runtime contract.

## 5. Markdown frontend

A route ending in `.md` is parsed as CommonMark-compatible Markdown with the following Lumo extensions:

1. Internal route links: `[[/guide|Read the guide]]`. The route must exist in the site manifest; the label is escaped text.
2. Admonition blocks: `:::note Title`, `:::tip Title` and `:::warning Title`, closed by `:::`. These lower to semantic `aside` elements with an explicit kind.
3. Component blocks: `:::lumo Counter(value={state.counter}) ... :::`. The component identifier must exist in the site imports; attributes use the ZTMF expression grammar. The block body is parsed as Markdown and supplied as the component's default slot.

Raw HTML in Markdown MUST be escaped as text in v1. The Markdown frontend MUST NOT accept arbitrary embedded scripts or inline event handlers. Front matter is not part of v1; route metadata and page-level metadata come from the site manifest and compiler defaults.

## 6. HTML frontend

A route ending in `.html` is a complete, authored HTML document, parsed with an HTML5-compatible parser and lowered to the shared IR. HTML is treated as trusted application source, not as untrusted remote content. It may contain standard HTML, CSS and module-script references according to project policy.

The compiler MUST NOT fetch arbitrary remote HTML includes. It MUST still validate resource URLs and local asset paths, reject `javascript:` URLs, detect missing local assets and report duplicate/invalid route metadata. HTML's ability to contain executable source is an explicit trust boundary: only files inside the project source tree are compiled.

The HTML frontend does not accept or reinterpret legacy ZTMF tags or syntax.

## 7. URL, asset and CSS policy

- Internal routes are origin-relative to the configured site base and are normalized before matching.
- Resource paths are resolved relative to the declaring source file, then emitted through the build asset manifest.
- Local paths MUST resolve inside the configured project root. Path traversal, absolute filesystem paths and symlink escapes are rejected.
- `javascript:` and unknown URL schemes are always rejected.
- Navigation links MAY use `https:`, `http:`, `mailto:` and `tel:`; media and stylesheet resources default to same-origin local assets or explicitly allowlisted HTTPS origins.
- `data:` and `blob:` URLs are not accepted in source attributes by default.
- CSS remains in external `.css` files. Framework-generated selectors and resets MUST be scoped; the compiler MUST NOT inject a global CSS reset.
- A new URL/resource capability requires an explicit policy update and security tests.

## 8. Diagnostics

Every parser or semantic diagnostic MUST include:
- stable diagnostic code;
- severity;
- source file;
- start and end line/column;
- concise message;
- optional related location and actionable hint.

A build with any error diagnostic MUST fail. Warnings MUST be distinguishable from errors. Diagnostics must not expose environment variables, credentials or absolute paths outside the project root.

## 9. Versioning and compatibility

- V1 is selected by the `ztmf 1` signature. Missing or unknown versions are hard errors.
- A breaking grammar or semantic change requires a new format major version. A compatible additive change may be introduced in a documented minor revision.
- The old unversioned syntax is not accepted. There is no adapter, fallback parser or implicit conversion.
- Markdown and HTML are independent source frontends. Their support does not imply support for previous ZTMF syntax.
- The specification is a design contract, not evidence that a parser already exists. Implementation and conformance fixtures are separate acceptance requirements.
