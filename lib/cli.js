import { detectRunCommand } from "#cli/detect-run-command";
import { Runner } from "#runner/index";

export async function runCli(config) {
  let runner = await Runner.init({ runCommand: detectRunCommand(), ...config });
  let { success } = await runner.run();

  if (!success) {
    process.exitCode = 1;
  }
}
