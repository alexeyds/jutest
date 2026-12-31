import path from "path";
import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

let fixturesDir = path.resolve(import.meta.dirname, '../example-run/fixtures');

jutest.describe("bin/jutest-examples", s => {
  s.test("lists examples of the current directory", async t => {
    let { exitCode, output } = await runBin('jutest-examples.js', { cwd: fixturesDir });

    t.equal(exitCode, 0);
    t.equal(output, "examples/cart/checkout\nexamples/cart/empty\nexamples/price\n");
  });
});
