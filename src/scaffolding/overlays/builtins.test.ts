import { describe, it, expect } from "vitest";
import { githubCiOverlay, githubCiReleaseOverlay } from "./builtins.js";

type Overlay = typeof githubCiOverlay;

function files(overlay: Overlay, vars: Record<string, string>) {
  return overlay.files(vars);
}

function content(overlay: Overlay, vars: Record<string, string>, path?: string): string {
  const all = files(overlay, vars);
  const file = path ? all.find((f) => f.path === path) : all[0];
  if (!file) throw new Error(`overlay produced no file ${path ?? ""}`);
  return file.content;
}

const PLUGIN = { kind: "plugin", sdk_version: "1.2.3" };
const WORKSPACE = { kind: "umbrella", sdk_version: "1.2.3" };

describe("github-ci overlay", () => {
  it("pins the SDK version and the action to it", () => {
    const yml = content(githubCiOverlay, PLUGIN);
    expect(yml).toContain("uses: MausTec/mt-sdk/action@v1.2.3");
    expect(yml).toContain('sdk-version: "1.2.3"');
    expect(yml).not.toContain("{{ sdk_version }}");
  });
});

describe("github-ci-release overlay", () => {
  it("never calls the reserved `mt-sdk release` command", () => {
    for (const vars of [PLUGIN, WORKSPACE]) {
      for (const file of files(githubCiReleaseOverlay, vars)) {
        expect(file.content.split("\n").filter((l) => /^\s*run:.*mt-sdk release/.test(l))).toEqual([]);
      }
    }
  });

  describe("single plugin", () => {
    it("releases on vX.Y.Z tags and checks the version", () => {
      const all = files(githubCiReleaseOverlay, PLUGIN);
      expect(all.map((f) => f.path)).toEqual([".github/workflows/release.yml"]);

      const yml = all[0]?.content ?? "";
      expect(yml).toContain('tags: ["v*.*.*"]');
      expect(yml).toContain('mt-sdk package --expect-version "${GITHUB_REF_NAME#v}"');
      expect(yml).toContain("uses: MausTec/mt-sdk/action@v1.2.3");
    });
  });

  describe("workspace", () => {
    it("adds the workflow and an executable helper script", () => {
      const all = files(githubCiReleaseOverlay, WORKSPACE);
      expect(all.map((f) => f.path)).toEqual([
        ".github/workflows/release.yml",
        ".github/scripts/prepare-release.sh",
      ]);
      expect(all.find((f) => f.path.endsWith(".sh"))?.executable).toBe(true);
      expect(all.every((f) => f.overwrite === false)).toBe(true);
    });

    it("makes one repo-wide release per release-* tag", () => {
      const yml = content(githubCiReleaseOverlay, WORKSPACE, ".github/workflows/release.yml");

      expect(yml).toContain('tags: ["release-*"]');
      expect(yml).toContain("workflow_dispatch:");
      expect(yml).toContain("uses: MausTec/mt-sdk/action@v1.2.3");
      expect(yml).toContain('sdk-version: "1.2.3"');
      expect(yml).toContain('EXCLUDE: ""');
      expect(yml).toContain("run: .github/scripts/prepare-release.sh");
      expect(yml).not.toContain("--plugin");
      expect(yml).not.toContain("{{ sdk_version }}");
    });

    it("keeps GitHub expressions and shell variables intact", () => {
      const yml = content(githubCiReleaseOverlay, WORKSPACE, ".github/workflows/release.yml");

      expect(yml).toContain("${{ inputs.tag || github.ref_name }}");
      expect(yml).toContain("${{ github.token }}");
      expect(yml).toContain('--notes-file "$RUNNER_TEMP/notes.md"');
      expect(yml).toContain("(`mt-sdk release`)");
    });

    it("emits the helper script verbatim, with escapes resolved", () => {
      const sh = content(githubCiReleaseOverlay, WORKSPACE, ".github/scripts/prepare-release.sh");

      expect(sh.startsWith("#!/usr/bin/env bash\n")).toBe(true);
      expect(sh).toContain('exclude="${EXCLUDE:-}"');
      expect(sh).toContain('work="${RUNNER_TEMP:?RUNNER_TEMP must be set}"');
      expect(sh).toContain("copy the folder it contains into the \\`plugins\\` folder");
      expect(sh).toContain("IFS=$'\\t' read -r name version file");
      expect(sh).toContain("printf '%s\\n' \"$prev_assets\"");
      expect(sh).not.toContain("\\${");
    });
  });
});
