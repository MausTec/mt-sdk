---
title: Packaging and Releases
description: Build workspaces, package plugins, and release them from CI.
sidebar:
  order: 4
related: [cli-reference, publishing-to-maus-hub]
---

Your `.mtp` file is the **source**. The `plugin.json` it compiles to is a
**build artifact**, like an object file: it is reproducible from the source, so
it does not belong in version control. Keep source in git, and distribute
artifacts through releases.

New projects created by `mt-sdk init` already ignore `*.json` for this reason.

## Workspaces

A repository with several plugins declares them in a root `mt-sdk.json`:

```json
{
  "workspace": {
    "strict": true,
    "members": ["drivers/*", "features/*"]
  }
}
```

From the workspace root:

```bash
mt-sdk build   # compile every member to <member>/dist/plugin.json
mt-sdk test    # run every member's .test.mtp files
```


## Packaging

```bash
mt-sdk package
```

writes one archive per plugin to `dist/packages/`:

```
dist/packages/
  lovense-driver-1.0.0.zip
  lovense-driver-1.0.0.zip.sha256
```

- The name and version come from the compiled plugin (`name`, `version`).
- The archive holds a single `<name>/plugin.json`. To install on a device,
  unzip it into the `plugins/` folder of the SD card.
- The `.sha256` file is in `sha256sum` format (`sha256sum -c` verifies it).
- Packaging is deterministic: the same source always produces the same
  archive and checksum (so as long as you use the same version of mt-sdk).
- Hand-written JSON plugins (a member with a `plugin.json` and no `.mtp`) are
  packaged as-is. In practice, you should never do this. In reality, there are test
  fixtures that do this. Don't be like the test fixtures. Always write MTP.
- Nothing is written unless every selected plugin builds and validates.

| Option | Purpose |
|--------|---------|
| `--plugin <name>` | Only package this plugin |
| `--expect-version <v>` | Fail unless the selected plugin is exactly this version |
| `-o, --out <dir>` | Output directory |
| `--dry-run` | Compute archives and checksums without writing |
| `--json` | Machine-readable result |

`mt-sdk release` is reserved for publishing these same archives to Maus-Hub.
It is not available yet (see [Publishing to Maus-Hub](doc:publishing-to-maus-hub)). When it is available, everybody will be pleased, and the
sun will shine and the rain will clear up and the birds will sing and there will 
be great harmony throughout the land.

## GitHub Actions

The SDK ships a composite action that installs a pinned SDK version and runs a
command:

```yaml
- uses: actions/checkout@v4
- uses: MausTec/mt-sdk/action@v1.1.0
  with:
    sdk-version: "1.1.0"   # or: sdk-version-file: .mt-sdk-version
    command: test           # test | build | package | none
    args: ""                # extra arguments, e.g. "--plugin lovense-driver"
```

`sdk-version` must be an exact version. Ranges and `latest` are rejected on
purpose: compiled output can change between compiler versions, so upgrading
should be a deliberate change. After the action runs, `mt-sdk` stays on the
`PATH` for later steps.

`mt-sdk init` can add ready-made `ci.yml` and `release.yml` workflows through
the GitHub Actions overlays.

### Tagging releases 

How a release is cut depends on the project:

- **Single-plugin project:** push a tag like `v1.2.3`. The workflow packages the
  plugin and fails if the tag does not match its `@version`.
- **Workspace:** push **one** tag like `release-2026.11.24` (or run the
  workflow manually and enter a tag name). One GitHub release is created that
  contains the package of every plugin, a combined `SHA256SUMS`, and release
  notes marking which plugin versions are new since the previous release.
  Plugins keep their own `@version`; nothing is tagged per plugin.

Releases are repo-wide on purpose. Per-plugin tags bury stable plugins under
the releases of chatty ones, and GitHub does not run workflows when more than
three tags are pushed at once, so push workspace release tags one at a time.

The workspace overlay generates `.github/workflows/release.yml` and
`.github/scripts/prepare-release.sh`. To keep example or concept plugins out of
releases, list their names (the `name` in the compiled `plugin.json`) in the
workflow's `EXCLUDE` variable.
