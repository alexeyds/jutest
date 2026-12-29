import path from "path";
import { jutest } from "jutest-stable";
import { runBin } from "#tests/support/run-bin.js";

let fixturesDir = path.resolve(import.meta.dirname, '../test-run/mutation-runner/fixtures');

function runMutation({ replace }) {
  let input = `
# changed tax

Mutate: price.js
<<<<<<< SEARCH
  return price + 10;
=======
  return ${replace};
>>>>>>> REPLACE

Test: price-tests.js
- adds tax
`;

  return runBin('jutest-mutations.js', { input, cwd: fixturesDir });
}

jutest.describe("bin/jutest-mutations", { startsWorker: true }, s => {
  s.test("verifies cases from stdin", async t => {
    let { exitCode, output } = await runMutation({ replace: "price" });

    t.equal(exitCode, 0);
    t.includes(output, "changed tax: verified");
  });

  s.test("fails when tests don't notice the mutation", async t => {
    let { exitCode, output } = await runMutation({ replace: "10 + price" });

    t.equal(exitCode, 1);
    t.includes(output, "changed tax: not verified");
  });
});
