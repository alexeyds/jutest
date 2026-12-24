import { MutationCaseResult } from "./mutation-case-result.js";

export class MutationRunResultBuilder {
  #baselineRunResult;
  #mutationCaseResults = [];

  constructor(baselineRunResult) {
    this.#baselineRunResult = baselineRunResult;
  }

  addCaseResult(mutationCase, runResult) {
    this.#mutationCaseResults.push(new MutationCaseResult({ case: mutationCase, runResult }));
  }

  build() {
    return {
      success: this.#isSuccessful,
      baselineRunResult: this.#baselineRunResult,
      mutationCaseResults: this.#mutationCaseResults,
    };
  }

  get #isSuccessful() {
    return this.#baselineRunResult.success && this.#mutationCaseResults.every(({ success }) => success);
  }
}
