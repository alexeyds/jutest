import path from "path";
import { jutest } from "jutest";
import { MutationRunner } from "#mutation-runner/index";

let rootDir = path.join(import.meta.dirname, 'fixtures');

function buildCase({ title="case", search="price + 10", replace="price", testFile='price-tests.js' }={}) {
  return `
# ${title}

price.js
<<<<<<< SEARCH
  return ${search};
=======
  return ${replace};
>>>>>>> REPLACE

${testFile}
`;
}

async function runCases(...cases) {
  let runner = await MutationRunner.init({ rootDir, casesText: cases.join('\n') });
  return runner.run();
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

    s.test("does not run mutations when tests fail without them", async t => {
      let { success, baselineRunResult, mutationCaseResults } = await runCases(
        buildCase({ testFile: 'failing-tests.js' }),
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
