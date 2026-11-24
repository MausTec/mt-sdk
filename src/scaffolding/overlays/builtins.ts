import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { OverlayDescriptor, TemplateVars } from "../types.js";
import { render } from "../render.js";

// ---------------------------------------------------------------------------
// .gitignore overlay
// ---------------------------------------------------------------------------

const GITIGNORE_TEMPLATE = `\
# mt-sdk build output
dist/

# MTP compilation artifacts 
# Note: Plugin JSON is not committed, this is a build artifact. It'd be like committing the .o files.
*.json.map
*.json

# Node
node_modules

# OS
.DS_Store
Thumbs.db
`;

export const gitignoreOverlay: OverlayDescriptor = {
  id: "gitignore",
  name: ".gitignore",
  description: "Add a .gitignore that excludes build output and commonly excluded files",
  defaultEnabled: true,

  files(_vars: TemplateVars) {
    return [
      { path: ".gitignore", content: GITIGNORE_TEMPLATE, overwrite: false },
    ];
  },

  detect(dir) {
    return existsSync(join(dir, ".gitignore"));
  },
};

// ---------------------------------------------------------------------------
// GitHub Actions CI overlay
// ---------------------------------------------------------------------------

const GITHUB_CI_TEMPLATE = `\
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    name: Build & Test
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      # Installs the pinned SDK version and builds.
      - name: Build
        uses: MausTec/mt-sdk/action@v1
        with:
          sdk-version: "{{ sdk_version }}"
          command: build

      - name: Test
        run: mt-sdk test
`;

export const githubCiOverlay: OverlayDescriptor = {
  id: "github-ci",
  name: "GitHub Actions CI",
  description: "Add a GitHub Actions workflow that builds and tests on push",
  defaultEnabled: false,

  files(vars: TemplateVars) {
    return [
      {
        path: ".github/workflows/ci.yml",
        content: render(GITHUB_CI_TEMPLATE, vars),
        overwrite: false,
      },
    ];
  },

  detect(dir) {
    const ciPath = join(dir, ".github/workflows/ci.yml");
    if (!existsSync(ciPath)) return false;
    try {
      return readFileSync(ciPath, "utf-8").includes("mt-sdk");
    } catch {
      return false;
    }
  },
};

// ---------------------------------------------------------------------------
// GitHub Actions CI Release overlay
// Package and attach plugin archives to a GitHub release on TAG push
// ---------------------------------------------------------------------------

// A single-plugin project is tagged "v1.2.3". A workspace holds many plugins
// that version independently, so its tags are "<plugin-name>-v1.2.3".
const GITHUB_CI_RELEASE_PLUGIN_TEMPLATE = `\
name: Release

on:
  push:
    tags: ["v*.*.*"]

permissions:
  contents: write

jobs:
  release:
    name: Release
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Test
        uses: MausTec/mt-sdk/action@v1
        with:
          sdk-version: "{{ sdk_version }}"
          command: test

      # Fails unless the plugin's @version matches the tag.
      - name: Package
        run: mt-sdk package --expect-version "\${GITHUB_REF_NAME#v}"

      - name: Create GitHub release
        env:
          GH_TOKEN: \${{ github.token }}
        run: |
          flags=""
          case "\${GITHUB_REF_NAME}" in *-*) flags="--prerelease" ;; esac
          gh release create "\${GITHUB_REF_NAME}" dist/packages/* --title "\${GITHUB_REF_NAME}" --generate-notes $flags

      # Reserved: publishing the same dist/packages archives to Maus Hub
      # (\`mt-sdk release\`) will be added here once it is available.
`;

const GITHUB_CI_RELEASE_WORKSPACE_TEMPLATE = `\
name: Release

on:
  push:
    tags: ["*-v*.*.*"]

permissions:
  contents: write

jobs:
  release:
    name: Release
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Parse tag
        id: tag
        run: |
          echo "name=\${GITHUB_REF_NAME%-v*}" >> "$GITHUB_OUTPUT"
          echo "version=\${GITHUB_REF_NAME##*-v}" >> "$GITHUB_OUTPUT"

      - name: Test
        uses: MausTec/mt-sdk/action@v1
        with:
          sdk-version: "{{ sdk_version }}"
          command: test

      # Fails unless the plugin's name and @version match the tag.
      - name: Package
        env:
          PLUGIN_NAME: \${{ steps.tag.outputs.name }}
          PLUGIN_VERSION: \${{ steps.tag.outputs.version }}
        run: mt-sdk package --plugin "$PLUGIN_NAME" --expect-version "$PLUGIN_VERSION"

      - name: Create GitHub release
        env:
          GH_TOKEN: \${{ github.token }}
          PLUGIN_VERSION: \${{ steps.tag.outputs.version }}
        run: |
          flags=""
          case "$PLUGIN_VERSION" in *-*) flags="--prerelease" ;; esac
          gh release create "\${GITHUB_REF_NAME}" dist/packages/* --title "\${GITHUB_REF_NAME}" --generate-notes $flags

      # Reserved: publishing the same dist/packages archives to Maus Hub
      # (\`mt-sdk release\`) will be added here once it is available.
`;

export const githubCiReleaseOverlay: OverlayDescriptor = {
  id: "github-ci-release",
  name: "GitHub Actions CI Release",
  description: "Add a GitHub Actions workflow that packages plugins and attaches them to a GitHub release on tag push",
  defaultEnabled: false,

  files(vars: TemplateVars) {
    const template =
      vars["kind"] === "umbrella"
        ? GITHUB_CI_RELEASE_WORKSPACE_TEMPLATE
        : GITHUB_CI_RELEASE_PLUGIN_TEMPLATE;

    return [
      {
        path: ".github/workflows/release.yml",
        content: render(template, vars),
        overwrite: false,
      },
    ];
  },

  detect(dir) {
    const releasePath = join(dir, ".github/workflows/release.yml");
    if (!existsSync(releasePath)) return false;
    try {
      return readFileSync(releasePath, "utf-8").includes("mt-sdk");
    } catch {
      return false;
    }
  }
}

// ---------------------------------------------------------------------------
// License overlay
// ---------------------------------------------------------------------------

const MIT_TEMPLATE = `\
MIT License

Copyright (c) {{ year }} {{ author }}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

const APACHE2_TEMPLATE = `\
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

Copyright {{ year }} {{ author }}

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
`;

export const licenseOverlay: OverlayDescriptor = {
  id: "license",
  name: "License file",
  description: "Add a LICENSE file (MIT, Apache-2.0, or none)",
  defaultEnabled: false,

  files(vars) {
    const licenseId = vars["license"] ?? "MIT";
    let template: string;

    switch (licenseId) {
      case "Apache-2.0":
        template = APACHE2_TEMPLATE;
        break;
      case "MIT":
      default:
        template = MIT_TEMPLATE;
        break;
    }

    return [
      {
        path: "LICENSE",
        content: render(template, vars),
        overwrite: false,
      },
    ];
  },

  detect(dir) {
    return existsSync(join(dir, "LICENSE")) || existsSync(join(dir, "LICENSE.md"));
  },
};

// ---------------------------------------------------------------------------
// README overlay
// ---------------------------------------------------------------------------

const README_PLUGIN_TEMPLATE = `\
# {{ display_name }}

> A Maus-Tec plugin built with [mt-sdk](https://github.com/maustec/mt-sdk).

## Development

\`\`\`sh
# Build
mt-sdk build

# Run tests
mt-sdk test
\`\`\`

## License

{{ license }}
`;

const README_UMBRELLA_TEMPLATE = `\
# {{ name }}

A Maus-Tec plugin workspace.

## Structure

\`\`\`
plugins/
  <plugin-name>/
    plugin.mtp
    tests/
\`\`\`

## Development

\`\`\`sh
# Build all plugins
mt-sdk build

# Run all tests
mt-sdk test
\`\`\`
`;

export const readmeOverlay: OverlayDescriptor = {
  id: "readme",
  name: "README",
  description: "Add a README.md with development instructions",
  defaultEnabled: true,

  files(vars) {
    const template =
      vars["kind"] === "umbrella" ? README_UMBRELLA_TEMPLATE : README_PLUGIN_TEMPLATE;
    return [
      {
        path: "README.md",
        content: render(template, vars),
        overwrite: false,
      },
    ];
  },

  detect(dir) {
    return existsSync(join(dir, "README.md"));
  },
};
