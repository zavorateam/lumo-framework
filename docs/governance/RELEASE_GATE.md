# Release gate

**Current state:** draft source-release automation is configured; no tag or release has been created.

## Tag contract

Pushing a tag in the form `vX.Y.Z` starts `.github/workflows/release-draft.yml`. The tag must match the `version` field in `package.json`.

Before creating a draft, the workflow:

1. Installs the lockfile with lifecycle scripts disabled.
2. Runs syntax and legacy source-contract tests.
3. Audits the production dependency tree.
4. Stops if any required validation fails.

The release job then creates:

- a tagged source archive in `.tar.gz` format;
- a tagged source archive in `.zip` format;
- an SPDX SBOM;
- a `SHA256SUMS` manifest covering the release assets.

The GitHub Release is created as a **draft**. A retry may refresh assets on an existing draft. The workflow refuses to overwrite an already published release.

## What this workflow does not do

- It does not publish to npm.
- It does not deploy or modify `zavorateam.github.io`.
- It does not claim that a source archive is a compiled production bundle.
- It does not certify the framework as stable or release-ready.

The package currently declares `private: true` and `license: UNLICENSED`. npm publication remains disabled. Publishing a public release requires owner review of the draft, a selected project license, the completed compiler/runtime/browser test gates and a release-readiness decision.

The current validation suite is a bootstrap suite. Parser correctness, component lifecycle, browser integration, XSS/URL handling, accessibility, Tailwind compatibility, performance and cross-browser support remain outstanding.
