import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { packageProject } from "./package.js";
import { buildProject } from "./project-build.js";

const PLUGIN = (ident: string, version: string): string => `\
defplugin ${ident} do
  @display_name "${ident}"
  @version      "${version}"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @description  "Fixture."
  @author       "Test"
  @license      "MIT"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  ["ui:notify"]

  on :speed_change with speed do
    if speed >= 100 do
      notify("hi")
    end
  end
end
`;

let root: string;

function write(rel: string, content: string): void {
  const path = join(root, rel);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, content);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "mt-sdk-package-"));
  write("mt-sdk.json", JSON.stringify({ workspace: { members: ["plugins/*"] } }));
  write("plugins/alpha/plugin.mtp", PLUGIN("Alpha", "1.2.3"));
  write("plugins/beta/plugin.mtp", PLUGIN("Beta", "0.1.0"));
  write("plugins/handwritten/plugin.json", JSON.stringify({ name: "handwritten", version: "2.0.0" }));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("buildProject", () => {
  it("compiles .mtp members, loads JSON members and never writes", () => {
    const project = buildProject({ cwd: root });

    expect(project.workspace).toBe(true);
    expect(project.members.map((m) => [m.relative, m.kind, m.name])).toEqual([
      ["plugins/alpha", "mtp-plugin", "alpha"],
      ["plugins/beta", "mtp-plugin", "beta"],
      ["plugins/handwritten", "json-plugin", "handwritten"],
    ]);
    expect(project.members[0]?.outPath).toBe(join(root, "plugins/alpha/dist/plugin.json"));
    expect(existsSync(join(root, "plugins/alpha/dist"))).toBe(false);
  });

  it("treats a lone directory outside any workspace as a single project", () => {
    const lone = mkdtempSync(join(tmpdir(), "mt-sdk-lone-"));
    try {
      writeFileSync(join(lone, "plugin.mtp"), PLUGIN("Solo", "3.0.0"));
      const project = buildProject({ cwd: lone });
      expect(project.workspace).toBe(false);
      expect(project.members).toHaveLength(1);
      expect(project.members[0]?.version).toBe("3.0.0");
    } finally {
      rmSync(lone, { recursive: true, force: true });
    }
  });

  it("finds the enclosing workspace from inside a member", () => {
    const project = buildProject({ cwd: join(root, "plugins/alpha") });
    expect(project.workspace).toBe(true);
    expect(project.root).toBe(root);
  });
});

describe("packageProject", () => {
  it("writes a zip and sha256 file per plugin, including JSON-only plugins", () => {
    const result = packageProject({ cwd: root });

    expect(result.ok).toBe(true);
    expect(result.packages.map((p) => p.fileName)).toEqual([
      "alpha-1.2.3.zip",
      "beta-0.1.0.zip",
      "handwritten-2.0.0.zip",
    ]);

    const alpha = result.packages[0]!;
    const zip = readFileSync(alpha.filePath);
    expect(createHash("sha256").update(zip).digest("hex")).toBe(alpha.sha256);
    expect(readFileSync(join(result.outDir, alpha.checksumFileName), "utf8")).toBe(
      `${alpha.sha256}  alpha-1.2.3.zip\n`,
    );
  });

  it("selects one plugin and verifies its version", () => {
    const ok = packageProject({ cwd: root, plugin: "alpha", expectVersion: "1.2.3" });
    expect(ok.ok).toBe(true);
    expect(ok.packages).toHaveLength(1);

    const bad = packageProject({ cwd: root, plugin: "alpha", expectVersion: "9.9.9", outDir: join(root, "out2") });
    expect(bad.ok).toBe(false);
    expect(bad.errors[0]?.message).toMatch(/expected/);
    expect(existsSync(join(root, "out2"))).toBe(false);
  });

  it("requires --plugin when expecting a version across several plugins", () => {
    const result = packageProject({ cwd: root, expectVersion: "1.2.3" });
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.message).toMatch(/--plugin/);
  });

  it("reports an unknown plugin", () => {
    const result = packageProject({ cwd: root, plugin: "nope" });
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.message).toMatch(/No plugin named "nope"/);
  });

  it("writes nothing when any plugin fails to build", () => {
    write("plugins/broken/plugin.mtp", "defplugin Broken do\n  this is not valid\nend\n");
    const result = packageProject({ cwd: root });

    expect(result.ok).toBe(false);
    expect(existsSync(result.outDir)).toBe(false);
  });

  it("rejects duplicate names", () => {
    write("plugins/alpha2/plugin.mtp", PLUGIN("Alpha", "1.2.3"));
    const result = packageProject({ cwd: root });

    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => /Duplicate plugin name "alpha"/.test(e.message))).toBe(true);
  });

  it("does not write on dry run", () => {
    const result = packageProject({ cwd: root, dryRun: true });
    expect(result.ok).toBe(true);
    expect(existsSync(result.outDir)).toBe(false);
  });
});
