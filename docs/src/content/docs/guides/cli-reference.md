---
title: "Command Line Reference"
description: "Every mt-sdk command and option: init, validate, build, test, simulate and package."
sidebar:
  order: 3
related: [getting-started, simulation, packaging-and-releases]
---

`mt-sdk` is installed with `npm install -g @maustec/mt-sdk` and needs Node.js 20 or later. Run `mt-sdk --help` for the command list, or `mt-sdk <command> --help` for any one command. `mt-sdk --version` prints the version.

| Command | Does |
|---------|------|
| [`init`](#init) | Scaffold a new plugin project or a workspace of plugins |
| [`validate`](#validate) | Check plugin source or JSON for problems -- DEPRECATED, DO NOT USE -- |
| [`build`](#build) | Compile `.mtp` source to `plugin.json` |
| [`test`](#test) | Run `.test.mtp` test suites |
| [`simulate`](#simulate) | Fire events at a plugin and show the trace |
| [`package`](#package) | Create installable `.zip` archives with checksums |

Commands that find files for you (`build`, `test`, `package`, `simulate`) work from the current folder by default, and `build`, `test` and `package` cover every member of a workspace. A workspace is a folder with an `mt-sdk.json` that lists its plugins. See [Packaging and Releases](doc:packaging-and-releases).

## init
 
```bash
mt-sdk init [name] [options]
```

Creates a new project from questions, or from flags when you pass `-y`.

| Option | Purpose |
|--------|---------|
| `--type <type>` | `plugin` for one plugin, or `umbrella` for a workspace of several |
| `--display-name <name>` | The name users see. Required with `-y` |
| `--plugin-type <type>` | `feature` (the default) or `ble_driver` |
| `--ble-name-prefix <prefix>` | Bluetooth name to match, for `ble_driver` projects |
| `--platforms <list>` | Comma-separated targets, such as `eom3k` |
| `--author <name>` | Author name |
| `--dir <path>` | Where to create the project. Defaults to `./<name>` |
| `--overlays <list>` | Extra files to add, from the list below |
| `--dry-run` | Show what would be created without writing anything |
| `-y, --yes` | Skip the questions |

Overlays you can add: `gitignore`, `github-ci` (build and test on push), `github-ci-release` (package plugins and attach them to a GitHub release), `license` and `readme`.

## validate

A deprecation already?? More likely than you think! 

** DO NOT USE **

The validate command is documented here for legacy purposes but has been superceded by `mt-sdk build`. This command should only be used if you are unfortunate enoguh to be the maintainer of a JSON only plugin that has not yet converted to MTP, and immediately after running this command you should convert your plugin to MTP. Why? Because when we get the bytecode engine online, you won't have to rewrite your plugin. Wow. Fun.

```bash
mt-sdk validate [paths...] [options]
```

Checks `.mtp` source or compiled plugin JSON. Without paths it looks in the current folder. It exits with a failing status when it finds errors.

| Option | Purpose |
|--------|---------|
| `--api <file>` | Validate against a custom API manifest JSON file |
| `--strict` | Treat warnings as failures too |
| `--json` | Print the results as JSON |

`mt-sdk build` runs the compiler's checks as well, so most projects only need `build` and `test`.

## build

```bash
mt-sdk build [path] [options]
```

Compiles `.mtp` source to `plugin.json`, the file the device loads. It prints errors and warnings with line and column, and exits with a failing status on errors. In a workspace it builds every member.

| Option | Purpose |
|--------|---------|
| `-o, --out <path>` | Output file or folder. Defaults to `plugin.json` next to the source, or the member's configured output in a workspace |

## test

```bash
mt-sdk test [path] [options]
```

Finds and runs every `.test.mtp` file under the folder, and exits with a failing status when any test fails. The test language is covered in [Testing](doc:testing). This command lets you override and specify *which* device and API you are testing against, which 
is helpful in device compatibility matrices.

| Option | Purpose |
|--------|---------|
| `--sku <sku>` | The device whose host functions to resolve, such as `EOM3K` |
| `--api <file>` | A custom API manifest. Overrides `--sku` |
| `--list` | List the test files found without running them |
| `--trace` | Capture an execution trace for each test |
| `--debug` | Print setup details to stderr |
| `--json` | Print the full results as JSON and nothing else |
| `--reporter <name>` | `auto` (default), `cli` or `github`. `auto` uses `github` inside GitHub Actions so failures show as annotations |

## simulate

```bash
mt-sdk simulate [path] [options]
```

Fires events at a plugin and prints the execution trace. See [Simulating Events](doc:simulation) for how to read it. This may be buggy, so proceed with caution. Generally speaking, the test command should be used, because that also executes in the actual runtime environment. This will help you diagnose execution logic errors, however. It's more useful for maintainers of the actual plugin system than plugin authors themselves. 

| Option | Purpose |
|--------|---------|
| `-e, --event <events...>` | Event names to fire, in order |
| `--arg <args...>` | A whole-number argument for each event |
| `-a, --api <sku>` | The device whose host functions to simulate. Defaults to `EOM3K` |
| `--no-trace` | Hide the trace |
| `--live` | Stream trace lines as they happen |
| `--json` | Print the trace as JSON |

## package

```bash
mt-sdk package [path] [options]
```

Builds each plugin and writes `<name>-<version>.zip` with a matching `.sha256` file to `dist/packages/`. Nothing is written unless every selected plugin builds and validates. See [Packaging and Releases](doc:packaging-and-releases).

| Option | Purpose |
|--------|---------|
| `-o, --out <dir>` | Output folder |
| `--plugin <name>` | Package only the plugin with this name |
| `--expect-version <version>` | Fail unless the selected plugin has exactly this version |
| `--dry-run` | Work out the archives and checksums without writing files |
| `--json` | Print the full result as JSON and nothing else |

## In scripts and CI

- `build`, `test`, and `package` exit with a failing status when they find a problem, so they work as pipeline steps. `simulate` does not, so use `test` for checks.
- `--json` on `test`, `package`, and `simulate` gives output meant for programs. It is also the best format to give an AI agent. See [Using AI Agents with the SDK](doc:ai-agents).
- The SDK ships a GitHub Action that pins an exact SDK version and runs `test`, `build` or `package`. See [Packaging and Releases](doc:packaging-and-releases).
