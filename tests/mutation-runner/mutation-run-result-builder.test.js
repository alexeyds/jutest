import { jutest } from "jutest";
import { MutationRunResultBuilder } from "#mutation-runner/mutation-run-result-builder";

let mutationCase = { title: "case", mutations: [], tests: [], sourceOverrides: {} };
let successfulRun = { success: true, errors: [] };
let failedRun = { success: false, errors: [] };
let runWithErrors = { success: false, errors: [{ title: "Run stopped", error: null }] };

function buildResult({ baselineRunResult=successfulRun, caseRunResults=[] }={}) {
  let builder = new MutationRunResultBuilder(baselineRunResult);
  caseRunResults.forEach(runResult => builder.addCaseResult(mutationCase, runResult));

  return builder.build();
}

jutest.describe("MutationRunResultBuilder", s => {
  s.describe("#build", s => {
    s.test("returns baseline result", t => {
      let { success, baselineRunResult, mutationCaseResults } = buildResult();

      t.equal(success, true);
      t.equal(baselineRunResult, successfulRun);
      t.same(mutationCaseResults, []);
    });

    s.test("returns results of added cases", t => {
      let { success, mutationCaseResults } = buildResult({ caseRunResults: [failedRun, runWithErrors] });

      t.equal(success, false);
      t.same(mutationCaseResults.map(result => result.case), [mutationCase, mutationCase]);
      t.same(mutationCaseResults.map(({ runResult }) => runResult), [failedRun, runWithErrors]);
      t.same(mutationCaseResults.map(result => result.success), [true, false]);
    });

    s.test("is successful when all cases are successful", t => {
      t.equal(buildResult({ caseRunResults: [failedRun, failedRun] }).success, true);
    });

    s.test("is not successful when baseline failed", t => {
      t.equal(buildResult({ baselineRunResult: failedRun }).success, false);
    });
  });
});
