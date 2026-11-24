import { resolve, relative } from "node:path";
import { Command } from "commander";
import { info, warn, error, success, dim } from "../output.js";
import { packageProject } from "../../core/package.js";

interface PackageCommandOptions {
  out?: string;
  plugin?: string;
  expectVersion?: string;
  dryRun?: boolean;
  json?: boolean;
}

function packageCmd(path: string | undefined, opts: PackageCommandOptions): void {
  const cwd = path ? resolve(path) : process.cwd();

  const result = packageProject({
    cwd,
    ...(opts.out !== undefined ? { outDir: resolve(opts.out) } : {}),
    ...(opts.plugin !== undefined ? { plugin: opts.plugin } : {}),
    ...(opts.expectVersion !== undefined ? { expectVersion: opts.expectVersion } : {}),
    ...(opts.dryRun !== undefined ? { dryRun: opts.dryRun } : {}),
  });

  process.exitCode = result.ok ? 0 : 1;

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  for (const issue of result.errors) {
    error(issue.message);
    for (const diag of issue.diagnostics ?? []) {
      const loc = diag.span && diag.span.line > 0 ? dim(` (${diag.span.line}:${diag.span.col})`) : "";
      error(`  ${diag.message}${loc}`);
    }
  }

  if (!result.ok) return;

  for (const pkg of result.packages) {
    info(`${pkg.name} ${pkg.version}  ${dim(pkg.sha256)}`);
    info(`  ${relative(process.cwd(), pkg.filePath) || pkg.filePath}`);
  }

  if (opts.dryRun) {
    warn("Dry run: no files were written.");
  } else {
    success(`Packaged ${result.packages.length} plugin(s) into ${relative(process.cwd(), result.outDir) || result.outDir}`);
  }
}

export const packageCommand = new Command("package")
  .description("Package built plugins into distributable <name>-<version>.zip archives with SHA-256 checksums")
  .argument("[path]", "workspace or project directory (default: cwd)")
  .option("-o, --out <dir>", "output directory (default: <root>/dist/packages)")
  .option("--plugin <name>", "only package the plugin with this name")
  .option("--expect-version <version>", "fail unless the selected plugin has exactly this version")
  .option("--dry-run", "compute archives and checksums without writing files")
  .option("--json", "print the full result as JSON and suppress other output")
  .action(packageCmd);
