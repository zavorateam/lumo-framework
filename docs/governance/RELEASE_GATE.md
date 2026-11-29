# Release gate

**Current state:** draft source-release automation is configured; no tag or release has been created. The compiler/browser build is not implemented yet.

## Owner-approved distribution model

1. GitHub Releases are a primary distribution channel.
2. The compiled browser build is a primary deliverable and must be usable as static files without a required application backend.
3. npm is also an intended distribution channel.

The project license is Apache-2.0. This decision is recorded in `LICENSE`, `package.json` and the owner-approved project instructions.

## Current tag contract

Pushing a tag in the form `vX.Y.Z` starts `.github/workflows/release-draft.yml`. The tag must match the `version` field in `package.json`.

Before creating a draft, the workflow:
1. Installs the lockfile with lifecycle scripts disabled.
2. Runs repository checks.
3. Audits the production dependency tree.
4. Stops if a required validation fails.

The current release job creates:
- a tagged source archive in `.tar.gz` format;
- a tagged source archive in `.zip` format;
- an SPDX SBOM;
- a `SHA256SUMS` manifest covering the release assets.

The GitHub Release is created as a **draft**. A retry may refresh assets on an existing draft. The workflow refuses to overwrite an already published release.

**Current limitation:** the workflow produces source evidence only. It does not yet compile or attach the browser build. Stage 5 must update it to build and attach the browser distribution from the same tagged source and compiler version.

## npm publication

The package currently declares `private: true` intentionally. It is licensed under Apache-2.0, but its compiler/runtime entrypoints do not yet exist. npm publication remains disabled until:
- a usable package layout and export map exist;
- package contents are tested from a clean install;
- license and third-party notices are verified;
- the compiler/runtime/build quality gates pass;
- the owner explicitly approves the actual publication.

npm is an approved intended channel, not an authorization to publish an incomplete package or to publish automatically on every tag.

## Required automated checks and branch policy

- CI, CodeQL and Secret Scanning are configured for pushes to `main` and `work/**`, pull requests to `main` and scheduled scans.
- Dependency Review runs on pull requests.
- Branch protection and repository rulesets are intentionally **not enabled**, per owner decision.
- Therefore, the workflows are expected to run and report their status, but GitHub does not enforce them as required merge checks through branch protection.

The workflow definitions use pinned GitHub Action commit SHAs and scoped permissions. A successful CodeQL workflow means the analysis job completed; it is not by itself a declaration that no security findings exist.

## What this workflow does not do

- It does not publish to npm.
- It does not deploy or modify `zavorateam.github.io`.
- It does not currently attach the compiled browser build.
- It does not certify the framework as stable or release-ready.

No tag, public release, npm publication or production deployment has been created during the current implementation work.

## Release-readiness requirements

The current validation suite checks repository syntax and selected specification contracts only. Release readiness still requires parser/compiler correctness, component lifecycle, browser integration, XSS/URL handling, accessibility, Tailwind compatibility, performance, cross-browser support, reproducible browser builds, third-party license inventory and independent review.
