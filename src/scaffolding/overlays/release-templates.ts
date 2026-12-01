/**
 * Templates for repo-wide ("workspace") releases: one GitHub release per tag
 * that attaches the package of every plugin in the workspace.
 *
 * Why repo-wide: tagging each plugin separately floods the Releases page with
 * one entry per plugin version, and GitHub does not run workflows when more
 * than three tags are pushed at once. One tag, one release, every plugin.
 */

export const RELEASE_WORKSPACE_WORKFLOW_TEMPLATE = `\
name: Release

# Repo-wide release workflow
#
# Packages all plugins and creates a GitHub release.
on:
  push:
    tags: ["release-*"]
  workflow_dispatch:
    inputs:
      tag:
        description: "Release tag to create, e.g. release-2026.11.24"
        required: true

permissions:
  contents: write

env:
  # Plugins that are examples or concepts and aren't released.
  # Space-separated plugin names (the \`name\` in the compiled plugin.json).
  EXCLUDE: ""

jobs:
  release:
    name: Release
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Validate tag
        env:
          TAG: \${{ inputs.tag || github.ref_name }}
        run: |
          if ! printf '%s' "$TAG" | grep -Eq '^release-[0-9A-Za-z._-]+$'; then
            echo "::error::Release tag '$TAG' must look like release-2026.11.24."
            exit 1
          fi

      - name: Test
        uses: MausTec/mt-sdk/action@v{{ sdk_version }}
        with:
          sdk-version: "{{ sdk_version }}"
          command: test

      - name: Package
        run: mt-sdk package

      - name: Prepare release assets
        env:
          GH_TOKEN: \${{ github.token }}
        run: .github/scripts/prepare-release.sh

      - name: Create GitHub release
        env:
          GH_TOKEN: \${{ github.token }}
          TAG: \${{ inputs.tag || github.ref_name }}
        run: |
          gh release create "$TAG" dist/packages/* \\
            --title "$TAG" \\
            --notes-file "$RUNNER_TEMP/notes.md" \\
            --target "$GITHUB_SHA"

      # Reserved: publish each plugin's archive from dist/packages to Maus Hub
      # (\`mt-sdk release\`) once that command is available. Hub versions are per
      # plugin, so that step should skip versions that are already published.
`;

export const RELEASE_WORKSPACE_SCRIPT = `\
#!/usr/bin/env bash
# Prepares the assets and release notes for a repo-wide release.
#
# Run from the repository root after \`mt-sdk package\` has written
# dist/packages. It:
#   - removes excluded plugins from dist/packages,
#   - merges the per-plugin checksum files into one SHA256SUMS,
#   - writes release notes to $RUNNER_TEMP/notes.md, marking which plugin
#     versions are new compared with the previous GitHub release.
#
# Environment:
#   EXCLUDE      Space-separated plugin names that are never released.
#   RUNNER_TEMP  Scratch directory (set automatically by GitHub Actions).
#   GH_TOKEN     Token for \`gh\`, used to read the previous release.

set -euo pipefail

exclude="\${EXCLUDE:-}"
work="\${RUNNER_TEMP:?RUNNER_TEMP must be set}"

mt-sdk package --dry-run --json > "$work/packages.json"

for name in $exclude; do
  rm -f dist/packages/"$name"-[0-9]*
done

if ! ls dist/packages/*.zip >/dev/null 2>&1; then
  echo "::error::No plugins left to release after exclusions."
  exit 1
fi

# One checksum file instead of one per plugin.
(cd dist/packages && cat ./*.sha256 > SHA256SUMS && rm ./*.sha256 && sha256sum -c SHA256SUMS)

prev="$(gh release list --limit 1 --json tagName --jq '.[0].tagName // empty')"
prev_assets=""
if [ -n "$prev" ]; then
  prev_assets="$(gh release view "$prev" --json assets --jq '.assets[].name')"
fi

{
  echo "Every plugin is attached below. Download the zip for the plugin you want, unzip it, and copy the folder it contains into the \\\`plugins\\\` folder on your device's SD card."
  echo
  echo "| Plugin | Version | Status |"
  echo "|--------|---------|--------|"
  jq -r --arg ex "$exclude" '($ex | split(" ")) as $skip | .packages[] | select([.name] | inside($skip) | not) | [.name, .version, .fileName] | @tsv' "$work/packages.json" |
    while IFS=$'\\t' read -r name version file; do
      if printf '%s\\n' "$prev_assets" | grep -qxF "$file"; then status="unchanged"; else status="**new**"; fi
      echo "| $name | $version | $status |"
    done
} > "$work/notes.md"
`;
