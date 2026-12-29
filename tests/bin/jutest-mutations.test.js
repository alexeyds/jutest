import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

jutest.describe("bin/jutest-mutations", s => {
  s.test("shows usage when asked for help", async t => {
    let { exitCode, output } = await runBin('jutest-mutations.js', { args: ['--help'] });

    t.equal(exitCode, 0);
    t.includes(output, "Usage:");
  });
});
