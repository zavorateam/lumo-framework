# Release gate

**Current state:** MOLT pre 0.1 preview implementation; no tag or release has been created.

## Owner-approved distribution model

1. GitHub Releases are a primary distribution channel.
2. The compiled browser build is a primary deliverable and must be deployable as static files without a required application backend.
3. npm is also an intended distribution channel.

The project license is Apache-2.0. The current npm package remains private while the compiler/runtime API and source language are preliminary.

## Current implementation evidence

The repository contains:
- a tokenizer and parser for the documented MOLT pre 0.1 subset;
- JavaScript code generation for supported declarations, expressions and statements;
- a one-page static compiler and CLI;
- a generated browser manifest, action module and runtime;
- a browser state/action store and a ZTMF component declaration surface;
- a working example project and parser/compiler/store/build tests.

This is a preview implementation, not a stable MOLT compiler or complete Lumo framework. The canonical MOLT grammar/type system, multi-route compilation, Markdown/HTML frontends, Dev Server/HMR, accessibility and full browser QA remain outstanding.

## Existing draft-release workflow

Pushing a tag in the form vX.Y.Z starts .github/workflows/release-draft.yml. The tag must match the version field in package.json.

The current workflow:
1. installs the lockfile with lifecycle scripts disabled;
2. runs npm run check;
3. audits production dependencies;
4. creates source tar.gz and zip archives;
5. generates an SPDX SBOM and SHA256SUMS;
6. creates or refreshes a draft GitHub Release only.

**Known gap:** the workflow does not yet invoke the MOLT-pre static compiler or attach the compiled browser build. Stage 11 must update it to build and attach the browser distribution from the same tagged source and compiler version.

## npm publication

npm publication is not currently enabled. Before enabling it:
- the canonical MOLT language contract must be reconciled with the main language project;
- package contents and exports must be tested from a clean install;
- license/third-party notices and npm package provenance must be reviewed;
- multi-route/compiler/runtime/security/browser quality gates must pass;
- the owner must explicitly approve publication.

npm is an approved intended channel, not an instruction to publish an incomplete package automatically.

## Required automated checks and branch policy

- CI, CodeQL and Secret Scanning are configured for pushes and pull requests.
- Dependency Review runs on pull requests.
- Branch protection and repository rulesets are intentionally not enabled per owner decision.
- Consequently, workflow checks run and report their status but are not configured as GitHub-required merge checks.

A successful CodeQL workflow means its analysis job completed; it does not by itself certify the absence of security findings.

## Deployment and downstream website

The framework's current static build can be generated locally/through the CLI. GitHub Pages deployment remains gated on a successful CI push to main; it has not been run as part of this implementation. The downstream repository zavorateam/zavorateam.github.io remains read-only and has not been modified.

## Release-readiness requirements

A public release is blocked until:
- canonical MOLT grammar/type integration is accepted;
- route-aware builds, runtime navigation and component updates work;
- parser/semantic/security/browser/accessibility tests pass;
- Tailwind v4 compatibility and CSS isolation are tested;
- a supported-browser matrix and performance budgets are documented;
- reproducible source and browser artifacts, SBOM, checksums and license inventory are verified;
- the owner approves the exact release and distribution actions.

No tag, public release, npm publication or production deployment has been created during this work.
