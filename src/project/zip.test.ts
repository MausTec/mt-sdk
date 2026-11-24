import { describe, it, expect } from "vitest";
import { inflateRawSync } from "node:zlib";
import { createZip, crc32 } from "./zip.js";

/** Read entries back out of a ZIP produced by createZip, via the central directory. */
function readZip(zip: Buffer): { path: string; data: Buffer; mode: number }[] {
  const eocd = zip.length - 22;
  expect(zip.readUInt32LE(eocd)).toBe(0x06054b50);

  const count = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  const out: { path: string; data: Buffer; mode: number }[] = [];

  for (let i = 0; i < count; i++) {
    expect(zip.readUInt32LE(p)).toBe(0x02014b50);
    const method = zip.readUInt16LE(p + 10);
    const crc = zip.readUInt32LE(p + 16);
    const csize = zip.readUInt32LE(p + 20);
    const usize = zip.readUInt32LE(p + 24);
    const nameLen = zip.readUInt16LE(p + 28);
    const mode = zip.readUInt32LE(p + 38) >>> 16;
    const local = zip.readUInt32LE(p + 42);
    const path = zip.toString("utf8", p + 46, p + 46 + nameLen);

    const localNameLen = zip.readUInt16LE(local + 26);
    const dataStart = local + 30 + localNameLen;
    const body = zip.subarray(dataStart, dataStart + csize);
    const data = method === 8 ? inflateRawSync(body) : Buffer.from(body);

    expect(data.length).toBe(usize);
    expect(crc32(data)).toBe(crc);
    out.push({ path, data, mode });
    p += 46 + nameLen;
  }

  return out;
}

describe("crc32", () => {
  it("matches the standard check value", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  });
});

describe("createZip", () => {
  it("round-trips entries, compressed or stored", () => {
    const big = Buffer.from("plugin ".repeat(500));
    const tiny = Buffer.from("x");
    const entries = readZip(
      createZip([
        { path: "a/plugin.json", data: big },
        { path: "b/plugin.json", data: tiny },
      ]),
    );

    expect(entries.map((e) => e.path)).toEqual(["a/plugin.json", "b/plugin.json"]);
    expect(entries[0]?.data.equals(big)).toBe(true);
    expect(entries[1]?.data.equals(tiny)).toBe(true);
    expect(entries[0]?.mode).toBe(0o100644);
  });

  it("is deterministic", () => {
    const entries = [{ path: "p/plugin.json", data: Buffer.from("{}\n") }];
    expect(createZip(entries).equals(createZip(entries))).toBe(true);
  });

  it.each(["../evil", "/abs", "a//b", "a\\b", "", "./x"])("rejects unsafe path %j", (path) => {
    expect(() => createZip([{ path, data: Buffer.from("x") }])).toThrow(/Unsafe path/);
  });
});
