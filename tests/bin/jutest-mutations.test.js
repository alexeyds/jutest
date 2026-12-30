import path from "path";
import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

let fixturesDir = path.resolve(import.meta.dirname, '../test-run/mutation-runner/fixtures');

jutest.describe("bin/jutest-mutations", { startsWorker: true }, s => {
  s.test("shows usage when asked for help", async t => {
    let { exitCode, output } = await runBin('jutest-mutations.js', { args: ['--help'] });

    t.equal(exitCode, 0);
    t.includes(output, "Usage:");
  });

  s.test("runs mutations from given locations", async t => {
    let { exitCode, output } = await runBin('jutest-mutations.js', { args: ['mutations'], cwd: fixturesDir });

    t.equal(exitCode, 0);
    t.includes(output, "Total: 3, No tests failed: 0");
  });
});
