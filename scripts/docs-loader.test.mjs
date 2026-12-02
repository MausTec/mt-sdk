import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findDocLinks, loadDocs, pagePath, parseDocMarkdown } from "./docs-loader.mjs";

const opts = { path: "reference/language/pipes.md", category: "language" };

describe("parseDocMarkdown", () => {
  it("reads Starlight-style frontmatter into a registry entry", () => {
    const entry = parseDocMarkdown(
      `---\ntitle: "Pipes"\ndescription: Chain calls.\nsidebar:\n  order: 9\nrelated: [functions, operators]\n---\n\nBody text.\n`,
      opts,
    );

    expect(entry).toEqual({
      id: "pipes",
      title: "Pipes",
      category: "language",
      summary: "Chain calls.",
      body: "Body text.\n",
      order: 9,
      related: ["functions", "operators"],
    });
  });

  it("lets docId override the file name", () => {
    const entry = parseDocMarkdown(`---\ntitle: T\ndescription: D\ndocId: overview\n---\nx`, {
      path: "reference/language/index.md",
      category: "language",
    });
    expect(entry.id).toBe("overview");
  });

  it("rejects missing or malformed metadata with the file path", () => {
    expect(() => parseDocMarkdown("no frontmatter", opts)).toThrow(/pipes\.md: missing frontmatter/);
    expect(() => parseDocMarkdown("---\ntitle: T\n---\nx", opts)).toThrow(/"description" is required/);
    expect(() => parseDocMarkdown("---\ntitle: T\ndescription: D\nrelated: x\n---\nx", opts)).toThrow(/"related" must be a list/);
    expect(() => parseDocMarkdown("---\ntitle: T\ndescription: D\n---\nx", { ...opts, path: "BadName.md" })).toThrow(/kebab-case/);
  });
});

describe("loadDocs", () => {
  function withContent(files) {
    const root = mkdtempSync(join(tmpdir(), "docs-loader-"));
    for (const dir of ["guides", "reference/language"]) mkdirSync(join(root, dir), { recursive: true });
    for (const [file, text] of Object.entries(files)) writeFileSync(join(root, file), text);
    return root;
  }
  const page = (extra = "", body = "x") => `---\ntitle: T\ndescription: D\n${extra}---\n${body}\n`;

  it("assigns categories from directories and keeps the source file", () => {
    const root = withContent({ "guides/start.md": page(), "reference/language/index.md": page("docId: overview\n") });
    try {
      const loaded = loadDocs(root).map(({ entry, file }) => [entry.id, entry.category, file]);
      expect(loaded).toEqual([
        ["start", "guide", "guides/start.md"],
        ["overview", "language", "reference/language/index.md"],
      ]);
    } finally {
      rmSync(root, { recursive: true });
    }
  });

  it("fails on duplicate ids and on links to unknown entries", () => {
    const dup = withContent({ "guides/a.md": page(), "reference/language/a.md": page() });
    const bad = withContent({ "guides/a.md": page("", "see [b](doc:missing)") });
    try {
      expect(() => loadDocs(dup)).toThrow(/duplicate entry id "a"/);
      expect(() => loadDocs(bad)).toThrow(/unknown doc entry "missing"/);
    } finally {
      rmSync(dup, { recursive: true });
      rmSync(bad, { recursive: true });
    }
  });

  it("loads the real documentation", () => {
    const loaded = loadDocs(new URL("../docs/src/content/docs", import.meta.url).pathname);
    expect(loaded.map((l) => l.entry.id)).toEqual(expect.arrayContaining(["getting-started", "overview", "pipes"]));
  });
});

describe("helpers", () => {
  it("finds doc links", () => {
    expect(findDocLinks("a [x](doc:one) and [y](doc:two-b) but not [z](./three/)")).toEqual(["one", "two-b"]);
  });

  it("maps source files to site page paths", () => {
    expect(pagePath("reference/language/index.md")).toBe("reference/language/");
    expect(pagePath("reference/language/pipes.md")).toBe("reference/language/pipes/");
    expect(pagePath("guides/getting-started.md")).toBe("guides/getting-started/");
  });
});
