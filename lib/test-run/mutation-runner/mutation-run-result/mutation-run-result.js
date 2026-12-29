import { MutationCaseResult } from "./mutation-case-result.js";

export class MutationRunResult {
  mutationCaseResults = [];

  constructor(baselineRunResult) {
    this.baselineRunResult = baselineRunResult;
  }

  get success() {
    return this.baselineRunResult.success && this.mutationCaseResults.every(({ success }) => success);
  }

  addCaseResult(mutationCase, runResult) {
    this.mutationCaseResults.push(new MutationCaseResult({ case: mutationCase, runResult }));
  }
}
