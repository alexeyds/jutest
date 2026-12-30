import path from "path";
import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationRunner } from "#test-run/mutation-runner/index";

let rootDir = path.join(import.meta.dirname, "fixtures");

async function runMutations({ locations=["mutations"] }={}) {
  let runner = await MutationRunner.init({ locations, testRunnerConfig: { rootDir } });
  return await runner.run();
}

function presentFailedTests({ file, cases }) {
  return {
    file: path.basename(file),
    cases: cases.map(({ title, caseResult }) => ({ title, failedTests: failedTestNames(caseResult.runResult) })),
  };
}

function failedTestNames({ testResults }) {
  return Object.values(testResults).filter(TestNodeResult.isFailed).map(({ node }) => node.name);
}

jutest.describe("MutationRunner", s => {
  s.describe("#run", s => {
    s.test("runs tests of all cases without mutations", { startsWorker: true }, async t => {
      let { success, baselineRunResult } = await runMutations({ locations: ["mutations"] });
      let testNames = Object.values(baselineRunResult.testResults).map(({ node }) => node.name);

      t.equal(success, true);
      t.equal(baselineRunResult.success, true);
      t.same(testNames.sort(), ["has a value", "includes tax"]);
    });

    s.test("runs tests of each case with its mutations", { startsWorker: true }, async t => {
      let { files } = await runMutations({ locations: ["mutations"] });

      t.same(files.map(presentFailedTests), [
        { file: "discount.txt", cases: [{ title: "no discount", failedTests: ["has a value"] }] },
        {
          file: "price.txt",
          cases: [
            { title: "free", failedTests: ["includes tax"] },
            { title: "no tax", failedTests: ["includes tax"] },
          ],
        },
      ]);
    });

    s.test("doesn't run mutations when tests fail without them", { startsWorker: true }, async t => {
      let { success, errors, baselineRunResult, files } = await runMutations({ locations: ["failing-baseline.txt"] });

      t.equal(success, false);
      t.same(errors, []);
      t.equal(baselineRunResult.testCounts.failed, 1);
      t.same(files, []);
    });

    s.test("doesn't run tests when any case is invalid", async t => {
      let { baselineRunResult } = await runMutations({ locations: ["mutations", "outdated-search.txt"] });
      t.equal(baselineRunResult, null);
    });

    s.test("returns errors of finding mutation files", async t => {
      let { success, errors, files } = await runMutations({ locations: ["missing"] });

      t.equal(success, false);
      t.same(errors, [`Can't read ${path.join(rootDir, "missing")} (ENOENT)`]);
      t.same(files, []);
    });

    s.test("returns errors of an invalid file", async t => {
      let { success, errors, files } = await runMutations({ locations: ["invalid-syntax.txt"] });

      t.equal(success, false);
      t.same(errors, []);
      t.same(files, [{
        file: path.join(rootDir, "invalid-syntax.txt"),
        errors: ['Invalid syntax: unexpected "price.js" (line 1)'],
        cases: [],
      }]);
    });

    s.test("returns errors of a case that can't be built", async t => {
      let { success, errors, files } = await runMutations({ locations: ["outdated-search.txt"] });

      t.equal(success, false);
      t.same(errors, []);
      t.same(files, [{
        file: path.join(rootDir, "outdated-search.txt"),
        errors: [],
        cases: [{ title: "no tax", errors: ["search text was not found in price.js (line 6)"], caseResult: null }],
      }]);
    });

    s.test("stops at the first invalid file", async t => {
      let { files } = await runMutations({ locations: ["invalid-syntax.txt", "outdated-search.txt"] });
      t.same(files.map(({ file }) => file), [path.join(rootDir, "invalid-syntax.txt")]);
    });
  });
});
