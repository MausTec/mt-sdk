/**
 * Project-level build: compile every plugin in a workspace (or the single
 * project in the current directory) without touching the file system.
 *
 * Shared by `mt-sdk build` (workspace mode) and `mt-sdk package`.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { build } from "./build.js";
import {
  discoverWorkspace,
  readProjectConfig,
  resolveProjectConfig,
} from "../project/workspace.js";

import type { LangDiagnostic } from "../lang/index.js";

export interface BuiltMember {
  /** Absolute path to the project directory. */
  dir: string;
  /** Path relative to the project root, for display ("." for a single project). */
  relative: string;
  /** `mtp-plugin` was compiled from source; `json-plugin` is hand-written JSON used as-is. */
  kind: "mtp-plugin" | "json-plugin";
  /**
   * Where `mt-sdk build` writes the compiled JSON for this member. Null for
   * `json-plugin` members, which have nothing to build.
   */
  outPath: string | null;
  /** The plugin.json text. Empty when the member failed to build. */
  json: string;
  name: string | undefined;
  version: string | undefined;
  diagnostics: LangDiagnostic[];
  ok: boolean;
}

export interface ProjectBuild {
  root: string;
  /** True when `root` is a workspace (mt-sdk.json with a `workspace` section). */
  workspace: boolean;
  members: BuiltMember[];
  /** Members that exist but have no plugin tooling yet (apps, unknown). */
  skipped: { relative: string; kind: string }[];
}

const ZERO_SPAN = { line: 0, col: 0, endLine: 0, endCol: 0 };

function failure(
  dir: string,
  rel: string,
  kind: BuiltMember["kind"],
  message: string,
): BuiltMember {
  return {
    dir,
    relative: rel,
    kind,
    outPath: null,
    json: "",
    name: undefined,
    version: undefined,
    diagnostics: [{ level: "error", message, span: ZERO_SPAN }],
    ok: false,
  };
}

function readIdentity(json: string): { name?: string; version?: string } | undefined {
  try {
    const parsed = JSON.parse(json) as { name?: unknown; version?: unknown };
    return {
      ...(typeof parsed.name === "string" ? { name: parsed.name } : {}),
      ...(typeof parsed.version === "string" ? { version: parsed.version } : {}),
    };
  } catch {
    return undefined;
  }
}

function buildMtpMember(
  dir: string,
  rel: string,
  srcPath: string,
  outPath: string,
): BuiltMember {
  let source: string;
  try {
    source = readFileSync(srcPath, "utf-8");
  } catch (e) {
    return failure(dir, rel, "mtp-plugin", `Could not read ${srcPath}: ${e instanceof Error ? e.message : String(e)}`);
  }

  const result = build({ source, filePath: srcPath });
  const identity = readIdentity(result.formattedJson);

  return {
    dir,
    relative: rel,
    kind: "mtp-plugin",
    outPath,
    json: result.formattedJson,
    name: identity?.name,
    version: identity?.version,
    diagnostics: result.diagnostics,
    ok: result.ok,
  };
}

function loadJsonMember(dir: string, rel: string): BuiltMember {
  const jsonPath = join(dir, "plugin.json");

  let json: string;
  try {
    json = readFileSync(jsonPath, "utf-8");
  } catch (e) {
    return failure(dir, rel, "json-plugin", `Could not read ${jsonPath}: ${e instanceof Error ? e.message : String(e)}`);
  }

  const identity = readIdentity(json);
  if (!identity) {
    return failure(dir, rel, "json-plugin", `${jsonPath} is not valid JSON.`);
  }

  return {
    dir,
    relative: rel,
    kind: "json-plugin",
    outPath: null,
    json,
    name: identity.name,
    version: identity.version,
    diagnostics: [],
    ok: true,
  };
}

/** Pick the source file for a standalone project directory. */
function findSingleProjectSource(dir: string): string | undefined {
  const config = resolveProjectConfig(readProjectConfig(dir));
  const configured = join(dir, config.src);

  if (existsSync(configured)) return configured;

  try {
    const found = readdirSync(dir)
      .filter((f) => f.endsWith(".mtp") && !f.endsWith(".test.mtp"))
      .sort()[0];

    return found ? join(dir, found) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Compile all plugin projects reachable from `cwd`.
 *
 * Inside a workspace, every `mtp-plugin` member is compiled and every
 * `json-plugin` member is loaded as-is. Outside a workspace, the project in
 * `cwd` is treated as the only member.
 */
export function buildProject(options?: { cwd?: string }): ProjectBuild {
  const cwd = options?.cwd ?? process.cwd();
  const workspace = discoverWorkspace(cwd);

  if (!workspace) {
    const members: BuiltMember[] = [];
    const src = findSingleProjectSource(cwd);

    if (src) {
      const config = resolveProjectConfig(readProjectConfig(cwd));
      members.push(buildMtpMember(cwd, ".", src, join(cwd, config.out)));

    } else if (existsSync(join(cwd, "plugin.json"))) {
      members.push(loadJsonMember(cwd, "."));
    }

    return { root: cwd, workspace: false, members, skipped: [] };
  }

  const members: BuiltMember[] = [];
  const skipped: ProjectBuild["skipped"] = [];

  for (const member of workspace.members) {
    const rel = member.relative || relative(workspace.root, member.dir);

    switch (member.kind) {
      case "mtp-plugin": {
        const srcPath = join(member.dir, member.config.src);

        if (!existsSync(srcPath)) {
          members.push(failure(member.dir, rel, "mtp-plugin", `Source file not found: ${srcPath}`));
          break;
        }

        members.push(buildMtpMember(member.dir, rel, srcPath, join(member.dir, member.config.out)));
        break;
      }
      
      case "json-plugin":
        members.push(loadJsonMember(member.dir, rel));
        break;

      default:
        skipped.push({ relative: rel, kind: member.kind });
    }
  }

  return { root: workspace.root, workspace: true, members, skipped };
}
