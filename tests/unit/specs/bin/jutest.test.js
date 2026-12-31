import path from "path";
import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');
let mutationFixturesDir = path.resolve(import.meta.dirname, '../test-run/mutation-runner/fixtures');
let exampleFixturesDir = path.resolve(import.meta.dirname, '../example-run/fixtures');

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

jutest.describe("bin/jutest run-mutations", { startsWorker: true }, s => {
  s.test("runs mutations from given locations", async t => {
    let { exitCode, output } = await runBin('jutest.js', { args: ['run-mutations', 'mutations'], cwd: mutationFixturesDir });

    t.equal(exitCode, 0);
    t.includes(output, "Total: 3, No tests failed: 0");
  });
});

jutest.describe("bin/jutest run-examples", s => {
  s.test("lists examples of the current directory", async t => {
    let { exitCode, output } = await runBin('jutest.js', { args: ['run-examples'], cwd: exampleFixturesDir });

    t.equal(exitCode, 0);
    t.equal(output, "examples/cart/checkout\nexamples/cart/empty\nexamples/price\n");
  });

  s.test("shows the full command in usage", async t => {
    let { exitCode, output } = await runBin('jutest.js', { args: ['run-examples', '--help'], cwd: exampleFixturesDir });

    t.equal(exitCode, 0);
    t.includes(output, "jutest.js run-examples [options] [locations]");
  });
});
