import path from "path";
import { jutest } from "jutest-stable";
import { MutationRunner } from "#test-run/mutation-runner/index";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = path.join(import.meta.dirname, "fixtures");

async function runMutations({ locations=["mutations"], output=new OutputMock() }={}) {
  let runner = await MutationRunner.init({ locations, testRunnerConfig: { rootDir, output } });
  return await runner.run();
}

function presentCaseResults({ file, caseResults }) {
  return { file: path.basename(file), cases: caseResults.map(presentCaseResult) };
}

function presentCaseResult({ title, failedTestGroups, notLoadedSourceOverrides }) {
  let failedTests = failedTestGroups.flatMap(({ tests }) => tests.map(({ name }) => name));
  return { title, failedTests, notLoadedSourceOverrides };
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

      t.same(files.map(presentCaseResults), [
        { file: "discount.txt", cases: [{ title: "no discount", failedTests: ["has a value"], notLoadedSourceOverrides: [] }] },
        {
          file: "price.txt",
          cases: [
            { title: "free", failedTests: ["includes tax"], notLoadedSourceOverrides: [] },
            { title: "no tax", failedTests: ["includes tax"], notLoadedSourceOverrides: [] },
          ],
        },
      ]);
    });

    s.test("only runs cases selected by lines", { startsWorker: true }, async t => {
      let { caseResults } = await runMutations({ locations: ["mutations/price.txt:14"] });
      t.same(caseResults.map(({ title }) => title), ["no tax"]);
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

    s.test("reports the result", async t => {
      let output = new OutputMock();
      await runMutations({ locations: ["invalid-syntax.txt"], output });

      t.includes(output.text, "./invalid-syntax.txt");
    });

    s.test("reports a failing baseline with reporters of test runs", { startsWorker: true }, async t => {
      let output = new OutputMock();
      await runMutations({ locations: ["failing-baseline.txt"], output });

      t.includes(output.text, "1) price is outdated");
      t.includes(output.text, "Total: 1, Failed: 1");
    });

    s.test("returns errors of finding mutation files", async t => {
      let { success, errors, files } = await runMutations({ locations: ["missing"] });

      t.equal(success, false);
      t.same(errors, [{
        file: null,
        lineNumber: null,
        caseTitle: null,
        message: `Can't read ${path.join(rootDir, "missing")} (ENOENT)`,
      }]);
      t.same(files, []);
    });

    s.test("returns errors of an invalid file", async t => {
      let { success, errors, files } = await runMutations({ locations: ["invalid-syntax.txt"] });

      t.equal(success, false);
      t.same(errors, [{
        file: path.join(rootDir, "invalid-syntax.txt"),
        lineNumber: 1,
        caseTitle: null,
        message: 'Invalid syntax: unexpected "price.js"',
      }]);
      t.same(files, []);
    });

    s.test("returns errors of a case that can't be built", async t => {
      let { success, errors, files } = await runMutations({ locations: ["outdated-search.txt"] });

      t.equal(success, false);
      t.same(errors, [{
        file: path.join(rootDir, "outdated-search.txt"),
        lineNumber: 6,
        caseTitle: "no tax",
        message: "search text was not found in price.js",
      }]);
      t.same(files, []);
    });

    s.test("stops at the first invalid file", async t => {
      let { errors } = await runMutations({ locations: ["invalid-syntax.txt", "outdated-search.txt"] });
      t.same(errors.map(({ file }) => file), [path.join(rootDir, "invalid-syntax.txt")]);
    });
  });
});
