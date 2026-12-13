# ADR: Manual Cookie Management

- Status: Accepted
- Date: 2026-12-13
- Decision owner: Project owner

## Context

Lumo is a browser-first framework. Cookie handling must remain under explicit application/developer control; framework lifecycle events must not silently create, mutate, delete, clear, or otherwise manage cookies.

Browser cookie behavior has platform-controlled parts. In particular, the browser may attach matching cookies to navigations and requests according to origin, cookie attributes, and request credential mode. JavaScript cannot set the forbidden `Cookie` request header or override all browser cookie policy. This ADR therefore defines the framework's behavior and API contract, not a promise to disable browser-native behavior globally.

## Decision

1. Cookie management is manual and opt-in. Lumo MUST NOT create, write, update, refresh, rotate, expire, delete, clear, or enumerate cookies automatically.
2. Lumo MUST NOT install implicit cookie banners, consent managers, tracking cookies, session cookies, persistence layers, or background cookie-maintenance jobs.
3. No cookie operation may be triggered implicitly by runtime initialization, hydration, rendering, navigation, state updates, component mounting/unmounting, task scheduling, or cleanup.
4. Any cookie read or mutation exposed by Lumo MUST happen only through an explicit application/developer invocation. The API must make the operation and its scope visible; no hidden side effects.
5. Framework-owned network helpers MUST make credential behavior explicit. Unless an API contract is deliberately changed by a separately accepted decision, requests initiated by Lumo helpers must use a no-credentials default; sending credentials requires an explicit per-request opt-in. The implementation must use browser-supported request options and must not claim control over browser navigations or unrelated third-party requests.
6. Lumo MUST NOT attempt to bypass browser cookie restrictions, same-origin policy, HttpOnly, Secure, SameSite, or other user-agent security controls.
7. Documentation and tests MUST distinguish Lumo-managed cookie operations from browser-managed cookie attachment and storage behavior.

## Consequences

- Applications decide when and whether to invoke cookie APIs.
- Cookie persistence, consent, session renewal, deletion, and cleanup belong to application code or an explicitly integrated library, never implicit framework behavior.
- Network APIs need a documented credential policy and tests for their defaults and explicit opt-in path.
- Full manual control over every cookie sent by the browser is not technically achievable from ordinary page JavaScript. Lumo must state this limitation accurately.

## Implementation and verification

This ADR records the normative requirement. It does not assert that the current runtime or all network paths already conform. Implementation work must audit every cookie API and request path, add deterministic tests for absence of implicit cookie side effects and credential defaults, and report any browser-controlled behavior that cannot be overridden.
