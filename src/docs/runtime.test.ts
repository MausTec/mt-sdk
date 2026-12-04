import { describe, expect, it } from "vitest";
import type { ApiDescriptor } from "@maustec/mt-runtimes";
import { transpile } from "../lang/index.js";
import { BUILTIN_SYNTAX, renderBuiltinsPage, renderDevicePage } from "./runtime.js";

/** A statement that uses each piece of syntax, to confirm the compiler emits the operation named in BUILTIN_SYNTAX. */
const SNIPPETS: Record<string, string> = {
  get_config: "int v\n    v = config.t",
  set: "int x\n    x = 3",
  add: "int a\n    int b\n    int r\n    r = a + b",
  sub: "int a\n    int b\n    int r\n    r = a - b",
  mul: "int a\n    int b\n    int r\n    r = a * b",
  div: "int a\n    int b\n    int r\n    r = a / b",
  concat: 'string s\n    s = "a" <> "b"',
  inc: "int x\n    x += 1",
  dec: "int x\n    x -= 1",
  eq: 'int x\n    if x == 1 do\n      log "a"\n    end',
  neq: 'int x\n    if x != 1 do\n      log "a"\n    end',
  gt: 'int x\n    if x > 1 do\n      log "a"\n    end',
  lt: 'int x\n    if x < 1 do\n      log "a"\n    end',
  gte: 'int x\n    if x >= 1 do\n      log "a"\n    end',
  lte: 'int x\n    if x <= 1 do\n      log "a"\n    end',
  getbyte: "int i\n    int v\n    v = $tape[i]",
  setbyte: "int i\n    $tape[i] = 2",
};

function actionsFor(body: string): string {
  const source = `defplugin T do
  @version "1.0.0"
  @sdk_version "~> 1.1.0"
  @type "feature"
  @platforms ["eom3k ~> 2.1.0"]
  @permissions []
  config do
    int t = 1
  end
  globals do
    int tape[8]
  end
  on :tick do
    ${body}
  end
end`;
  const result = transpile(source);
  expect(result.diagnostics.filter((d) => d.level === "error")).toEqual([]);
  return JSON.stringify((result.plugin as unknown as { events: { tick: { actions: unknown } } }).events.tick.actions);
}

describe("BUILTIN_SYNTAX", () => {
  it("has a snippet for every entry, and each compiles to the operation it names", () => {
    expect(Object.keys(SNIPPETS).sort()).toEqual(Object.keys(BUILTIN_SYNTAX).sort());
    for (const [op, body] of Object.entries(SNIPPETS)) {
      expect(actionsFor(body), op).toContain(`"${op}":`);
    }
  });
});

const API: ApiDescriptor = {
  product: "core",
  version: "1.0.0",
  functions: [
    { name: "add", permission: null, description: "Adds.", args: [{ name: "a", type: "int" }, { name: "b", type: "int" }], returns: { type: "int" } },
    { name: "mod", permission: null, description: "Remainder.", args: [{ name: "a", type: "int" }, { name: "b", type: "int" }], returns: { type: "int" } },
  ],
  events: [],
};

describe("renderBuiltinsPage", () => {
  const page = renderBuiltinsPage(API);

  it("points at the language syntax and lists only operations present in the descriptor", () => {
    expect(page).toContain("Prefer the syntax");
    expect(page).toContain("| `add` | `a + b` |");
    expect(page).not.toContain("| `sub` |");
  });

  it("badges only the functions that have syntax", () => {
    expect(page.match(/badge-syntax/g)).toHaveLength(1);
    expect(page).toContain("In MTP, write `a + b` instead.");
  });

  it("does not add syntax hints to device pages", () => {
    expect(renderDevicePage(API, "Device")).not.toContain("badge-syntax");
  });
});
