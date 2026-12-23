import path from "path";
import { jutest } from "jutest";
import { runCli } from "#cli";
import { detectRunCommand } from "#cli/detect-run-command";

let fixturesDir = path.join(import.meta.dirname, 'runner', 'fixtures');

async function captureExitCode(config) {
  let originalExitCode = process.exitCode;
  process.exitCode = undefined;

  try {
    await runCli({ rootDir: fixturesDir, reporters: [], ...config });
    return process.exitCode;
  } finally {
    process.exitCode = originalExitCode;
  }
}

async function captureRunCommand(config) {
  let runCommand;

  class ContextReporter {
    constructor(context) {
      runCommand = context.runCommand;
    }
  }

  await runCli({ rootDir: fixturesDir, locationsToRun: [], reporters: [ContextReporter], ...config });
  return runCommand;
}

jutest.describe("runCli", { startsWorker: true }, s => {
  s.test("sets failure exit code if run was not successful", async t => {
    t.equal(await captureExitCode({ locationsToRun: ['broken.js'] }), 1);
  });

  s.test("keeps exit code if run was successful", async t => {
    t.equal(await captureExitCode({ locationsToRun: [] }), undefined);
  });

  s.test("detects run command unless it is configured", async t => {
    t.equal(await captureRunCommand(), detectRunCommand());
    t.equal(await captureRunCommand({ runCommand: 'custom' }), 'custom');
  });
});
