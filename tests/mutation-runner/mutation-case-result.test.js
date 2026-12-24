import { jutest } from "jutest";
import { MutationCaseResult } from "#mutation-runner/mutation-case-result";

let mutationCase = { title: "case", mutations: [], tests: [] };

jutest.describe("MutationCaseResult", s => {
  s.describe("constructor", s => {
    s.test("stores case and its run result", t => {
      let runResult = { errors: [] };
      let mutationCaseResult = new MutationCaseResult({ case: mutationCase, runResult });

      t.equal(mutationCaseResult.case, mutationCase);
      t.equal(mutationCaseResult.runResult, runResult);
    });
  });

  s.describe("#success", s => {
    s.test("is true if run had no errors", t => {
      t.equal(new MutationCaseResult({ case: mutationCase, runResult: { errors: [] } }).success, true);
    });

    s.test("is false if run had errors", t => {
      let runResult = { errors: [{ title: "Run stopped", error: null }] };
      t.equal(new MutationCaseResult({ case: mutationCase, runResult }).success, false);
    });
  });
});
