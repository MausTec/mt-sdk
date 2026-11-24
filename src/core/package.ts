/**
 * `mt-sdk package`: turn built plugins into distributable archives.
 *
 * Each plugin becomes `<name>-<version>.zip` containing a single
 * `<name>/plugin.json`, plus a `<name>-<version>.zip.sha256` file in
 * `sha256sum` format. The archive can be unzipped straight into a device's
 * `plugins/` folder, and the (archive, checksum) pair is the unit a package
 * registry such as Maus-Hub stores per version.
 *
 */

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { buildProject } from "./project-build.js";
import { createZip } from "../project/zip.js";

import type { LangDiagnostic } from "../lang/index.js";

export interface PackageOptions {
  /** Directory to discover the workspace/project from. Default: `process.cwd()`. */
  cwd?: string;
  /** Output directory. Default: `<project root>/dist/packages`. */
  outDir?: string;
  /** Only package the plugin with this `name`. */
  plugin?: string;
  /** Fail unless the selected plugin has exactly this version (e.g. to verify a release tag). */
  expectVersion?: string;
  /** Compute everything but do not write any files. */
  dryRun?: boolean;
}

export interface PackagedPlugin {
  name: string;
  version: string;
  /** Project directory relative to the project root. */
  source: string;
  fileName: string;
  /** Absolute path to the archive (written unless `dryRun`). */
  filePath: string;
  checksumFileName: string;
  sha256: string;
  size: number;
}

export interface PackageIssue {
  /** Project directory relative to the project root, when the issue is member-specific. */
  source?: string;
  message: string;
  diagnostics?: LangDiagnostic[];
}

export interface PackageResult {
  ok: boolean;
  root: string;
  outDir: string;
  packages: PackagedPlugin[];
  errors: PackageIssue[];
}

const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
// Mirrors Hub's version validation.
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?(\+[a-zA-Z0-9.]+)?$/;

export function packageProject(options?: PackageOptions): PackageResult {
  const project = buildProject(options?.cwd !== undefined ? { cwd: options.cwd } : undefined);
  const outDir = options?.outDir ?? join(project.root, "dist", "packages");
  const errors: PackageIssue[] = [];
  const packages: PackagedPlugin[] = [];

  const result = (): PackageResult => ({ ok: errors.length === 0, root: project.root, outDir, packages, errors });

  if (project.members.length === 0) {
    errors.push({ message: "No plugins found to package." });
    return result();
  }

  let selected = project.members;

  if (options?.plugin !== undefined) {
    selected = project.members.filter((m) => m.name === options.plugin);
    if (selected.length === 0) {
      const known = project.members.map((m) => m.name ?? `(unnamed: ${m.relative})`).join(", ");
      errors.push({ message: `No plugin named "${options.plugin}" found. Available: ${known}` });
      return result();
    }
  } else if (options?.expectVersion !== undefined && selected.length > 1) {
    errors.push({ message: "--expect-version applies to a single plugin; select one with --plugin." });
    return result();
  }

  const seen = new Map<string, string>();
  const pendingWrites = new Map<string, Buffer>();

  for (const member of selected) {
    if (!member.ok) {
      errors.push({
        source: member.relative,
        message: `Build failed for ${member.relative}.`,
        diagnostics: member.diagnostics.filter((d) => d.level === "error"),
      });
      continue;
    }

    const { name, version } = member;

    if (!name || !NAME_PATTERN.test(name)) {
      errors.push({
        source: member.relative,
        message: `Plugin in ${member.relative} has a missing or unsafe name${name ? ` ("${name}")` : ""}. Names may contain letters, digits, ".", "_" and "-".`,
      });
      continue;
    }

    if (!version || !SEMVER_PATTERN.test(version)) {
      errors.push({
        source: member.relative,
        message: `Plugin "${name}" has a missing or invalid version${version ? ` ("${version}")` : ""}; expected semver such as 1.2.3.`,
      });
      continue;
    }

    if (options?.expectVersion !== undefined && version !== options.expectVersion) {
      errors.push({
        source: member.relative,
        message: `Plugin "${name}" is version ${version}, but ${options.expectVersion} was expected.`,
      });
      continue;
    }

    const previous = seen.get(name);
    if (previous !== undefined) {
      errors.push({
        source: member.relative,
        message: `Duplicate plugin name "${name}" (also in ${previous}).`,
      });
      continue;
    }
    
    seen.set(name, member.relative);

    const json = member.json.endsWith("\n") ? member.json : `${member.json}\n`;
    const zip = createZip([{ path: `${name}/plugin.json`, data: Buffer.from(json, "utf8") }]);
    const sha256 = createHash("sha256").update(zip).digest("hex");
    const fileName = `${name}-${version}.zip`;
    const checksumFileName = `${fileName}.sha256`;

    packages.push({
      name,
      version,
      source: member.relative,
      fileName,
      filePath: join(outDir, fileName),
      checksumFileName,
      sha256,
      size: zip.length,
    });

    pendingWrites.set(join(outDir, fileName), zip);
    pendingWrites.set(join(outDir, checksumFileName), Buffer.from(`${sha256}  ${fileName}\n`, "utf8"));
  }

  // Write nothing unless every selected plugin packaged cleanly.
  if (errors.length === 0 && options?.dryRun !== true) {
    mkdirSync(outDir, { recursive: true });
    for (const [path, data] of pendingWrites) writeFileSync(path, data);
  }

  return result();
}
