import { describe, it, expect } from "vitest";
import { githubCiOverlay, githubCiReleaseOverlay } from "./builtins.js";

function content(overlay: typeof githubCiOverlay, vars: Record<string, string>): string {
  const file = overlay.files(vars)[0];
  if (!file) throw new Error("overlay produced no files");
  return file.content;
}

describe("github-ci overlay", () => {
  it("pins the SDK version and uses the shared action", () => {
    const yml = content(githubCiOverlay, { kind: "plugin", sdk_version: "1.2.3" });
    expect(yml).toContain("uses: MausTec/mt-sdk/action@v1");
    expect(yml).toContain('sdk-version: "1.2.3"');
    expect(yml).not.toContain("{{");
  });
});

describe("github-ci-release overlay", () => {
  it("never calls the reserved `mt-sdk release` command", () => {
    for (const kind of ["plugin", "umbrella"]) {
      const yml = content(githubCiReleaseOverlay, { kind, sdk_version: "1.2.3" });
      expect(yml.split("\n").filter((l) => /^\s*run:.*mt-sdk release/.test(l))).toEqual([]);
      expect(yml).toContain("mt-sdk package");
      expect(yml).toContain('sdk-version: "1.2.3"');
    }
  });

  it("tags single plugins as vX.Y.Z and workspace plugins as <name>-vX.Y.Z", () => {
    const single = content(githubCiReleaseOverlay, { kind: "plugin", sdk_version: "1.2.3" });
    const multi = content(githubCiReleaseOverlay, { kind: "umbrella", sdk_version: "1.2.3" });

    expect(single).toContain('tags: ["v*.*.*"]');
    expect(single).toContain('--expect-version "${GITHUB_REF_NAME#v}"');
    expect(multi).toContain('tags: ["*-v*.*.*"]');
    expect(multi).toContain('--plugin "$PLUGIN_NAME" --expect-version "$PLUGIN_VERSION"');
  });

  it("keeps GitHub expressions intact", () => {
    const yml = content(githubCiReleaseOverlay, { kind: "umbrella", sdk_version: "1.2.3" });
    expect(yml).toContain("${{ github.token }}");
    expect(yml).toContain("${{ steps.tag.outputs.name }}");
  });
});
