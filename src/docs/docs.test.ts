/**
 * The contents of the docs are actually tested here to ensure the examples compile and links work.
 * 
 * Pretty neat, huh?
 */

import { describe, expect, it } from "vitest";
import { formatPluginJson, transpile } from "../lang/index.js";
import {
  SDK_DOCS,
  getAllDocs,
  getDoc,
  getDocsByCategory,
  registerSdkDocs,
  renderDocBody,
} from "./index.js";

registerSdkDocs();

/** Fenced code blocks as `{ lang, meta, code }`, in document order. */
function fences(markdown: string): { lang: string; meta: string; code: string }[] {
  return [...markdown.matchAll(/```(\w+)([^\n]*)\n([\s\S]*?)```/g)].map((m) => ({
    lang: m[1]!,
    meta: m[2]!.trim(),
    code: m[3]!,
  }));
}

/** Complete plugins shown in a body (not fragments or test files). */
function pluginBlocks(markdown: string): string[] {
  return fences(markdown)
    .filter((f) => f.lang === "mtp" && f.code.trimStart().startsWith("defplugin"))
    .map((f) => f.code);
}

function compileErrors(source: string): string[] {
  return transpile(source)
    .diagnostics.filter((d) => d.level === "error")
    .map((d) => `${d.span?.line ?? "?"}: ${d.message}`);
}

describe("SDK docs content", () => {
  it("registers every entry once, even when called repeatedly", () => {
    registerSdkDocs();
    expect(getAllDocs()).toHaveLength(SDK_DOCS.length);
    expect(new Set(SDK_DOCS.map((e) => e.id)).size).toBe(SDK_DOCS.length);
  });

  it("has the basic language topics and a getting started guide", () => {
    const languageIds = getDocsByCategory("language").map((e) => e.id);
    expect(languageIds[0]).toBe("overview");
    expect(languageIds).toEqual(
      expect.arrayContaining(["defplugin", "config", "globals", "types", "variables", "operators", "functions", "events", "pipes", "control-flow", "testing"]),
    );
    expect(getDocsByCategory("guide")[0]?.id).toBe("getting-started");
  });

  it("compiles every complete plugin shown in a body", () => {
    let checked = 0;
    for (const entry of SDK_DOCS) {
      for (const source of pluginBlocks(entry.body)) {
        expect(compileErrors(source), `${entry.id}:\n${source}`).toEqual([]);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it("keeps compiled JSON blocks in sync with the compiler", () => {
    let checked = 0;
    for (const entry of SDK_DOCS) {
      const blocks = fences(entry.body);
      blocks.forEach((block, i) => {
        if (block.lang !== "json" || !block.meta.includes('title="plugin.json"')) return;
        const source = blocks[i - 1];
        expect(source?.lang, `${entry.id}: plugin.json block must follow its plugin.mtp block`).toBe("mtp");
        expect(formatPluginJson(transpile(source!.code).plugin).trim()).toBe(block.code.trim());
        checked++;
      });
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("rendering", () => {
  it("renders links as plain text naming the entry when no resolver is given", () => {
    const body = renderDocBody(getDoc("overview")!);
    expect(body).toContain("Plugin structure (`defplugin`)");
    expect(body).not.toContain("(doc:");
    expect(body.startsWith("---")).toBe(false);
  });

  it("resolves links with the supplied resolver and appends related entries", () => {
    const body = renderDocBody(getDoc("pipes")!, { linkTo: (id) => `/docs/${id}/` });
    expect(body).toContain("[Functions](/docs/functions/)");
    expect(body).toContain("## See also");
  });
});
