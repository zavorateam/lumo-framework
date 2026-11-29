# ADR 0002 — Browser runtime, global state and component contract

- **Status:** Proposed design for owner review
- **Date:** 2026-11-29
- **Scope:** browser runtime, application state, routing and components

## Context

The framework needs a predictable browser execution model that complements the new ZTMF language and compiler pipeline. Declarative components and JavaScript components must not become two unrelated component systems. Global state must remain coherent across SPA route changes, while components must have bounded ownership and reliable teardown.

## Proposed decisions

1. **ES module runtime, no legacy global.** The new browser API is an ES module entrypoint. The old `window.Lumo` global is not preserved.
2. **Static-first output.** The compiler emits usable HTML and a versioned manifest for each route. The browser runtime hydrates and enhances this output. No application server or SSR dependency is assumed.
3. **One application store.** A site manifest owns one JSON-compatible reactive store. It survives client-side route changes and resets to the compiled initial state on full reload. Persistent storage is opt-in and not part of v1.
4. **Reducers are synchronous and pure.** Declared action exports receive an immutable state snapshot and normalized payload, then return a validated top-level replacement patch or `null`. Async side effects live outside reducers and dispatch a serializable result when complete.
5. **One component descriptor.** ZTMF components compile into the same descriptor contract as JavaScript ES modules.
6. **Single root in v1.** Each component produces exactly one declared HTML root element. A root wrapper is not injected by the framework.
7. **Scoped lifecycle ownership.** Every component has an AbortSignal, explicit cleanup callbacks, immutable props, store subscriptions and idempotent destruction.
8. **Transactional navigation.** New route content is prepared before the active route is destroyed. Failed navigation leaves the current route and state intact.
9. **Trusted source boundary.** Imported JavaScript modules are ordinary trusted application code, not sandboxed. ZTMF expressions remain restricted ASTs and are never evaluated as JavaScript strings.

## Alternatives considered

- **Retain `window.Lumo`:** rejected because it couples the redesigned runtime to accidental prototype API and global namespace collisions.
- **Separate declarative and JavaScript component APIs:** rejected because props, lifecycle and cleanup would diverge.
- **Independent state per route or component:** rejected because it makes cross-route state ownership unpredictable.
- **Asynchronous reducers with implicit replay:** rejected because replay can duplicate side effects and introduce race-dependent results.
- **Client-only rendering:** rejected in favor of usable static HTML and progressive enhancement.
- **Destroy old route before preparing new route:** rejected because a failed load would leave the user with an empty or partial application.

## Consequences and open review points

- The single-root component rule simplifies ownership and semantic DOM placement but constrains fragment components.
- Synchronous pure reducers are predictable; asynchronous effects need a separate controller/component pattern.
- Static route artifacts and manifests must be versioned and validated.
- The package export map and exact API typings are deferred to Stage 5.
- Browser support, history/scroll/focus details and CSS integration must be tested before release.
- This ADR and its companion specs are design proposals, not implemented product behavior.
