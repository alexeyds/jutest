import { jutest } from "jutest-stable";
import { MutationRunResult } from "#test-run/mutation-runner/mutation-run-result/index";

let mutationCase = { title: "case", mutations: [], tests: [], sourceOverrides: {} };
let successfulRun = { success: true, errors: [] };
let failedRun = { success: false, errors: [] };
let runWithErrors = { success: false, errors: [{ title: "Run stopped", error: null }] };

function buildResult({ baselineRunResult=successfulRun, caseRunResults=[] }={}) {
  let mutationRunResult = new MutationRunResult(baselineRunResult);
  caseRunResults.forEach(runResult => mutationRunResult.addCaseResult(mutationCase, runResult));

  return mutationRunResult;
}

jutest.describe("MutationRunResult", s => {
  s.describe("constructor", s => {
    s.test("stores baseline result and starts without case results", t => {
      let { baselineRunResult, mutationCaseResults } = buildResult();

      t.equal(baselineRunResult, successfulRun);
      t.same(mutationCaseResults, []);
    });
  });

  s.describe("#addCaseResult", s => {
    s.test("adds results in order", t => {
      let { mutationCaseResults } = buildResult({ caseRunResults: [failedRun, runWithErrors] });

      t.same(mutationCaseResults.map(result => result.case), [mutationCase, mutationCase]);
      t.same(mutationCaseResults.map(({ runResult }) => runResult), [failedRun, runWithErrors]);
    });
  });

  s.describe("#success", s => {
    s.test("is true if baseline passed and all cases are successful", t => {
      t.equal(buildResult().success, true);
      t.equal(buildResult({ caseRunResults: [failedRun, failedRun] }).success, true);
    });

    s.test("is false if any case is not successful", t => {
      t.equal(buildResult({ caseRunResults: [failedRun, runWithErrors] }).success, false);
    });

    s.test("is false if baseline failed", t => {
      t.equal(buildResult({ baselineRunResult: failedRun }).success, false);
    });
  });
});
