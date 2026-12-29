import path from "path";
import { jutest } from "jutest-stable";
import { MutationRunner } from "#test-run/mutation-runner/index";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = path.join(import.meta.dirname, 'fixtures');

function buildCase({ title="case", search="price + 10", replace="price", testFile='price-tests.js', testName="adds tax" }={}) {
  return `
# ${title}

Mutate: price.js
<<<<<<< SEARCH
  return ${search};
=======
  return ${replace};
>>>>>>> REPLACE

Test: ${testFile}
- ${testName}
`;
}

async function runCases(...cases) {
  let { result } = await runAndReportCases(...cases);
  return result;
}

async function runAndReportCases(...cases) {
  let output = new OutputMock();
  let runner = await MutationRunner.init({ rootDir, output, casesText: cases.join('\n') });

  return { result: await runner.run(), text: output.text };
}

jutest.describe("MutationRunner", { startsWorker: true }, s => {
  s.describe("#run", s => {
    s.test("runs tests without mutations and then with mutations of every case", async t => {
      let { success, baselineRunResult, mutationCaseResults } = await runCases(
        buildCase({ title: "no tax" }),
        buildCase({ title: "same tax", replace: "10 + price" }),
      );

      t.equal(success, false);
      t.equal(baselineRunResult.testCounts.passed, 1);
      t.same(mutationCaseResults.map(result => result.case.title), ["no tax", "same tax"]);
      t.same(mutationCaseResults.map(result => result.success), [true, false]);
    });

    s.test("is successful when tests detect mutations of all cases", async t => {
      let { success } = await runCases(buildCase({ title: "no tax" }), buildCase({ title: "double tax", replace: "price + 20" }));
      t.equal(success, true);
    });

    s.test("is not successful when any case is invalid", async t => {
      t.same(await runCases(buildCase(), buildCase({ search: "missing" })), { success: false });
    });

    s.test("reports run results", async t => {
      let { text } = await runAndReportCases(buildCase({ title: "no tax" }));

      t.includes(text, "no tax: verified");
      t.includes(text, "adds tax: failed as expected");
    });

    s.test("reports invalid cases", async t => {
      let { text } = await runAndReportCases(buildCase({ title: "invalid", search: "missing" }));
      t.includes(text, '"invalid": Search text was not found in ./price.js');
    });

    s.test("reports wrong test names without running mutations", async t => {
      let { result, text } = await runAndReportCases(buildCase({ title: "invalid", testName: "adds taxes" }), buildCase());

      t.same(result, { success: false });
      t.includes(text, '"invalid": "adds taxes" was not found in ./price-tests.js, similar tests:\n    adds tax');
    });

    s.test("does not run mutations when tests fail without them", async t => {
      let { success, baselineRunResult, mutationCaseResults } = await runCases(
        buildCase({ testFile: 'failing-tests.js', testName: "always fails" }),
        buildCase(),
      );

      t.equal(baselineRunResult.success, false);
      t.same(mutationCaseResults, []);
      t.equal(success, false);
    });

    s.test("is not successful when mutated run has errors", async t => {
      let { success, baselineRunResult, mutationCaseResults: [mutationCaseResult] } = await runCases(buildCase({ replace: "price +" }));

      t.equal(baselineRunResult.success, true);
      t.equal(mutationCaseResult.success, false);
      t.equal(success, false);
    });
  });
});
