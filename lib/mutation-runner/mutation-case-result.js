export class MutationCaseResult {
  constructor({ case: mutationCase, runResult }) {
    this.case = mutationCase;
    this.runResult = runResult;
  }

  get success() {
    return this.runResult.errors.length === 0;
  }
}
