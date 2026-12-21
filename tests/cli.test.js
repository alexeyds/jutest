import path from "path";
import { jutest } from "jutest";
import { runCli } from "#cli";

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

jutest.describe("runCli", s => {
  s.test("sets failure exit code if run was not successful", async t => {
    t.equal(await captureExitCode({ locationsToRun: ['broken.js'] }), 1);
  });

  s.test("keeps exit code if run was successful", async t => {
    t.equal(await captureExitCode({ locationsToRun: [] }), undefined);
  });
});
