# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- VS Code extension: `mtp` and `mtp-test` fenced code blocks in Markdown files
  are highlighted as MTP.
- Documentation site guides: installing the VS Code extension, simulating
  events, a command line reference, publishing to Maus-Hub (coming soon), using
  AI agents with the SDK, and reporting issues.
- `CODE_OF_CONDUCT.md`.
- The builtins reference now steers toward the language syntax: a table of
  which operations have syntax, and a "prefer" badge on each of them.
- `mt-sdk package`: builds plugins into deterministic `<name>-<version>.zip`
  archives with `.sha256` checksum files (installable by unzipping into a
  device's `plugins/` folder). Supports `--plugin`, `--expect-version`,
  `--out`, `--dry-run` and `--json`. This is the artifact the future
  `mt-sdk release` (publish to Maus-Hub) will upload.
- `mt-sdk build` now builds every plugin in a workspace (to each member's
  configured `out`, default `dist/plugin.json`).
- Reusable GitHub composite action (`MausTec/mt-sdk/action`) that installs a
  pinned SDK version and runs `test`, `build` or `package`.

### Changed

- The `github-ci` and `github-ci-release` overlays use the composite action and
  pin both the SDK version and the action version to the SDK that scaffolded
  them. The release overlay now packages plugins and attaches them to a GitHub
  release instead of calling `mt-sdk release`, which does not exist yet.
- Workspace projects release repo-wide: pushing one `release-YYYY.MM.DD` tag
  (or running the workflow manually) creates a single GitHub release with every
  plugin's package and a combined `SHA256SUMS`. The overlay also adds
  `.github/scripts/prepare-release.sh`. Single-plugin projects still release on
  `vX.Y.Z` tags.
- Scaffolded files can be marked `executable`; the writer sets mode 0755.

- Bumped `@maustec/mt-runtimes` dependency to its v1 release.

## [1.0.0] - 2026-09-16

First stable release of the SDK, covering the full plugin authoring pipeline
(lexer -> parser -> linker/validation -> emitter), a WASM-backed simulation
runtime that mirrors real hardware, a `.test.mtp` test framework, and CLI/VSCode tooling.

### Added

- **Test framework**: new `.test.mtp` language support — dedicated lexer
  tokens and parser (`Test parser finalized as a subclass instead of standalone
  parser`), a JSON expression evaluator for assertions, and a test runner
  under `src/lang/test` with diagnostic logging, filename-origin tracking, and
  formatted assertion-failure reporting.
- **CLI**: migrated to Commander, adding a proper test runner command with
  reporters, a `--live` simulator flag for viewing live runtime traces, and a
  project scaffolding module for generating new plugin projects.
- **Runtime**: runtime error raising support, runtime tracing, global
  variable access from the host simulator, and a `result` identifier to
  capture the value of `call`/`emit` during test execution.
- **VSCode extension**: extended to recognize and edit `.test.mtp` files.
- **Platform resolution**: support for `file:`-based platform definitions to
  speed up local development across plugin/API combinations.
- Documentation scaffold, ready for content population.
- CI pipeline for automated builds/tests.

### Changed

- Converted the plugin runtime to bind function/event arguments positionally,
  dropping named-argument call syntax (emitter and test runtime updated to
  match; corresponding cleanup follow-up tracked in `mt-runtimes`).
- Updated the emitter to emit the canonical `get_config` instead of
  `get_plugin_config`, now that config lookups live in the plugin core
  runtime.
- Refactored the host simulator runtime to consume the new WASM module
  interface from `mt-runtimes`.
- Renamed `src/core` to `src/analysis` to clarify its role as the JSON
  plugin analyzer, and introduced new top-level developer entrypoints under
  `src/core/`.
- Moved workspace/project detection out of the CLI and into its own module.
- Always emit `status` in pipe calls; removed implicit first-argument
  variable reach in the runtime.
- Aligned the VSCode extension package version with the `mt-sdk` package
  version.

### Fixed

- Split test-specific lexer tokens out of the plugin namespace to avoid
  polluting it for non-test plugin code.

[Unreleased]: https://github.com/MausTec/mt-sdk/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/MausTec/mt-sdk/compare/v0.1.0...v1.0.0
