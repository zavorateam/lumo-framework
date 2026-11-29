# Component Contract v1 — Draft Specification

- **Status:** Draft; runtime implementation is partial and not yet conformant
- **Contract identifier:** `lumo.component/1`
- **Applies to:** declarative ZTMF components and JavaScript ES module components

The component system has one contract. A declarative component is compiled into the same runtime descriptor consumed by a JavaScript component. There is no separate lifecycle or prop model for the two forms. The compiler-generated descriptor and authored JavaScript descriptor are validated by the same runtime validator.

## 1. Design requirements

A component MUST have:

- a statically resolved name and module reference;
- a versioned descriptor;
- a validated prop schema;
- one declared HTML root element;
- a deterministic creation/update/destruction lifecycle;
- explicit event declarations;
- an optional default child slot;
- scoped access to application state and declared actions;
- an AbortSignal and explicit cleanup ownership.

Components MUST NOT silently create independent global stores, mutate the application store directly, inject arbitrary HTML strings or register undeclared global listeners.

## 2. JavaScript component descriptor

A JavaScript component is an ES module whose default export is a descriptor:

```js
export default {
  apiVersion: 1,
  root: "output",

  props: {
    label: { type: "string", required: false, default: "Status" },
    value: { type: "number", required: true }
  },

  events: {
    activate: "number"
  },

  create(context) {
    const root = document.createElement("output");
    let props = context.props;

    const render = () => {
      root.textContent = `${props.label}: ${props.value}`;
    };

    render();

    return {
      root,

      connected() {
        root.addEventListener("click", () => {
          context.emit("activate", props.value);
        }, { signal: context.signal });

        context.slots.default?.mount(root);
      },

      update({ props: nextProps }) {
        props = nextProps;
        render();
      },

      destroy() {
        // Release resources not already tied to context.signal.
      }
    };
  }
};
```

The descriptor fields are:

| Field | Requirement |
|---|---|
| `apiVersion` | Required integer. Must equal `1`. |
| `root` | Required lowercase HTML tag name for the single root element. Must be a permitted non-void element. |
| `props` | Required prop schema; may be empty. |
| `events` | Optional map of emitted event names to JSON value types. |
| `create(context)` | Required synchronous factory returning a component instance. |

The factory MUST NOT return a Promise. The returned instance MUST contain `root` and a synchronous `destroy()` method. `connected()` and `update()` are optional synchronous hooks. If the component declares props, `update()` SHOULD be implemented; if omitted, the component is recreated when any prop changes, with the old instance destroyed after the replacement is prepared. The `root` MUST be one detached HTML Element whose `localName` matches the descriptor's `root`. A component cannot return multiple roots or a DocumentFragment in v1.

The framework inserts the root itself. A component owns that root and its descendants, but not its parent, siblings or the global document. The framework MUST NOT wrap every component in an extra generic element: the declared root is the actual DOM root.

## 3. Prop schema

Supported types are `string`, `number`, `boolean`, `object`, `array` and `null`.

A prop descriptor has:

- `type`: one supported type;
- `required`: optional boolean, default false;
- `default`: optional JSON-compatible literal.

A prop cannot be both required and assigned a default. Unknown props, missing required props and invalid types fail validation before `create()` is called. Props are deeply immutable snapshots. A component receives a new snapshot when a prop changes; it must not mutate the provided object.

ZTMF `props` declarations and JavaScript descriptor `props` are normalized into the same schema. Defaults are applied by the compiler/runtime boundary before the component is created.

## 4. Component context

The factory receives a scoped context object:

| Member | Contract |
|---|---|
| `props` | Initial deeply immutable, validated props. |
| `store.getSnapshot()` | Current immutable application-state snapshot. |
| `store.subscribe(listener)` | Immediate initial notification, then committed updates; returns idempotent unsubscribe. |
| `dispatch(actionName, payload?)` | Invoke a declared synchronous action reducer. |
| `emit(eventName, detail)` | Emit a declared component event after validating its JSON-compatible detail type. |
| `signal` | Component-scoped AbortSignal, aborted before destruction. |
| `onCleanup(callback)` | Register a synchronous cleanup callback; callbacks run once in reverse registration order. |
| `slots.default.mount(target)` | Mount the default slot once into the component root or one of its descendants. The target must belong to this component. |

The context object and its members are stable for the component instance. They do not expose a mutable store reference or the native event object. Component event details must be JSON-compatible and match the event type declared in the descriptor.

A store subscription automatically belongs to the component lifetime. Explicitly invoking the returned unsubscribe function is still permitted and idempotent. Cleanup registered through `onCleanup` is synchronous; asynchronous cleanup is not part of v1.

## 5. Lifecycle

The v1 lifecycle is:

```mermaid
stateDiagram-v2
  [*] --> Validating
  Validating --> Creating: descriptor and props valid
  Validating --> Failed: validation error
  Creating --> Prepared: create() returns valid instance
  Creating --> Failed: create() throws or invalid root
  Prepared --> Connected: root inserted
  Connected --> Updating: props changed
  Updating --> Connected: update() completed
  Connected --> Destroying: route leave or app destroy
  Updating --> Destroying: route leave or app destroy
  Destroying --> Destroyed: cleanup attempted
  Failed --> Destroying
  Destroyed --> [*]
```

Lifecycle guarantees:

1. Descriptor and props validation occurs before user component code runs.
2. `create(context)` is called once per mounted instance.
3. The returned root is validated while detached.
4. The runtime inserts the root into the parent.
5. `connected()`, when present, is called exactly once after insertion.
6. `update({ props, previousProps })`, when present, is called after validated prop changes. Both arguments are immutable snapshots.
7. On removal, the signal is aborted, `destroy()` is called once, and registered cleanup callbacks run in reverse order.
8. Destruction is idempotent; a second destroy attempt has no additional effect.

All lifecycle hooks are synchronous in v1. Components may start asynchronous work, but they must use the component AbortSignal, catch rejected Promises and avoid mutating DOM after destruction.

## 6. Declarative ZTMF components

A declarative component has a `props` section and exactly one root element in its `view` section:

```ztmf
ztmf 1

component Counter {
  props {
    value: number required
    label: string = "Clicks"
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

The compiler lowers this source into a descriptor with `apiVersion: 1`, a root tag of `output`, the normalized prop schema and generated binding/update logic. It uses the same validation, root ownership and destruction rules as a JavaScript component.

A component view with zero or multiple root elements is a compile-time error in v1. Fragments can still be used inside the single root element. This restriction may be revisited in a future major contract version.

## 7. Slots and children

V1 has one optional unnamed default slot. ZTMF component children and Markdown component-block bodies populate that slot.

- A component may mount the slot once.
- The target must be the component root or a descendant owned by the instance.
- The framework validates target ownership and rejects attempts to mount into an unrelated element.
- If the component does not mount its default slot, child content is not rendered.
- Named slots, slot props and multiple slot outlets are reserved for a future version.

## 8. Events

A JavaScript component declares emitted event names and payload types in `events`. It emits through `context.emit(name, detail)`. Undeclared event names or invalid payload types are errors.

A parent may bind a declared component event through the same ZTMF event-reference syntax used for native DOM events:

```ztmf
StatusBadge(value: state.count, on.activate: actions.selectCount)
```

For a component event, modifiers `.once` is supported. DOM-only modifiers `.prevent` and `.stop` are invalid for component events; `.self` is also invalid because the emitted event has no native target element.

## 9. Failure isolation

A descriptor/schema/root validation error prevents mounting. If `create()`, `connected()` or `update()` throws:

1. the component is marked failed;
2. the AbortSignal is aborted;
3. any returned instance is destroyed if possible;
4. registered cleanup callbacks are attempted in reverse order;
5. runtime-owned nodes are removed;
6. an accessible error placeholder is rendered in the failed component's location.

A cleanup exception is reported but does not stop remaining cleanup. A component failure must not destroy unrelated sibling instances. Production diagnostics do not expose internal stack traces or private filesystem paths.

## 10. Trust and security boundary

JavaScript component modules are authored application code and execute with the page's ordinary browser privileges. This contract does not sandbox them. Modules must be statically imported from the project source tree and included in the compiler's dependency graph.

The framework's own generated components MUST use DOM APIs and text nodes for dynamic text. They MUST NOT interpolate untrusted values into `innerHTML`. Components must not use global document queries to locate or modify nodes outside their root. This is an ownership contract and a testable engineering rule, not a browser security boundary against malicious first-party code.

## 11. Conformance requirements

Component implementation is not accepted until tests cover:

- descriptor version and schema validation;
- required/default/unknown props;
- root element type, root count and parent-context validity;
- declarative-to-JavaScript descriptor equivalence;
- create/connected/update/destroy ordering;
- immutable props and store snapshots;
- event declaration and payload validation;
- slot ownership and single-mount behavior;
- AbortSignal timing and cleanup order;
- failure isolation and sibling survival;
- route-level mass teardown and repeated idempotent destruction.

This document is a draft contract. Its examples are design fixtures, not a claim that the runtime exists.

## 12. Current implementation evidence and limits

The current runtime implements API version validation, a single non-void HTML root check,
prop schema/type/default/required-key validation, declared event-name and JSON-payload checks,
same-origin build-directory module resolution, synchronous create/connected/update hooks,
AbortSignal cancellation, reverse-order registered cleanup and idempotent component destruction.
A component failure is isolated and reported with an accessible placeholder.

The following v1 requirements remain incomplete and MUST NOT be claimed as implemented:
- declarative .ztmf component-file frontend and descriptor generation;
- automatic recreation when a component omits update();
- transfer of authored child content into the default slot and component-event binding to parent actions;
- complete runtime manifest/schema validation before mounting every component;
- browser integration tests for lifecycle failure, focus, route transitions and sibling survival.

onCleanup callbacks are awaited defensively by the runtime, although the intended v1 contract is
synchronous. Imported JavaScript remains trusted first-party code and is not sandboxed.
