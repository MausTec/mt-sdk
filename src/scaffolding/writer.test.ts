import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeScaffold } from "./writer.js";
import type { ScaffoldResult } from "./types.js";

describe("writeScaffold", () => {
  it("marks executable files 0755 and leaves others alone", () => {
    const dir = mkdtempSync(join(tmpdir(), "mt-sdk-writer-"));

    try {
      const result = {
        targetDir: dir,
        files: [
          { path: ".github/scripts/run.sh", content: "#!/usr/bin/env bash\n", overwrite: false, executable: true },
          { path: "plain.txt", content: "hi\n", overwrite: false },
        ],
      } as unknown as ScaffoldResult;

      const report = writeScaffold(result);

      expect(report.errors).toEqual([]);
      expect(report.written).toEqual([".github/scripts/run.sh", "plain.txt"]);
      expect(statSync(join(dir, ".github/scripts/run.sh")).mode & 0o111).toBe(0o111);
      expect(statSync(join(dir, "plain.txt")).mode & 0o111).toBe(0);
      expect(readFileSync(join(dir, "plain.txt"), "utf8")).toBe("hi\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
