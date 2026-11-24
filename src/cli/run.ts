import { Command } from "commander";
import { version } from "./version.js";
import { validateCommand } from "./commands/validate.js";
import { buildCommand } from "./commands/build.js";
import { packageCommand } from "./commands/package.js";
import { simulateCommand } from "./commands/simulate.js";
import { testCommand } from "./commands/test.js";
import { initCommand } from "./commands/init.js";

/**
 * Entry point for the mt-sdk CLI.
 * Parses process.argv and dispatches to the appropriate command.
 */
export async function run(): Promise<void> {
  const program = new Command()
    .name("mt-sdk")
    .description("Maus-Tec Plugin Development Toolkit")
    .version(version, "-V, --version");

  program
    .addCommand(initCommand)
    .addCommand(validateCommand)
    .addCommand(buildCommand)
    .addCommand(packageCommand)
    // `release` is reserved for publishing packages to Maus Hub (package + upload).
    .addCommand(simulateCommand)
    .addCommand(testCommand);

  await program.parseAsync();
}

