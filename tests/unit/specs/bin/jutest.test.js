import path from "path";
import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');

function runJutest(...args) {
  return runBin('jutest.js', { args, cwd: fixturesDir });
}

jutest.describe("bin/jutest", { startsWorker: true }, s => {
  s.test("runs test file and reports failed tests", async t => {
    let { exitCode, output } = await runJutest('cart-tests.js');

    t.equal(exitCode, 1);
    t.includes(output, "Total: 8, Failed: 2, Skipped: 1");
    t.match(output, /Cart#total fails on purpose\n\n\s+expected: 11\n\s+got: 10\n/);
    t.includes(output, "Cart#checkout fails on purpose when it doesn't reject");
  });

  s.test("exits successfully when all tests pass", async t => {
    let { exitCode, output } = await runJutest('cart-tests.js', '--tags', 'price=5');

    t.equal(exitCode, 0);
    t.includes(output, "Total: 1, Failed: 0");
  });
});
