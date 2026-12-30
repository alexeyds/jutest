export class MutationRunResult {
  baselineRunResult = null;
  errors = [];
  files = [];

  get success() {
    return !this.hasErrors && !this.#isBaselineFailed && this.caseResultsWithoutFailedTests.length === 0;
  }

  get hasErrors() {
    return this.errors.length > 0;
  }

  get caseResults() {
    return this.files.flatMap(({ caseResults }) => caseResults);
  }

  get caseResultsWithoutFailedTests() {
    return this.caseResults.filter(({ hasFailedTests }) => !hasFailedTests);
  }

  get #isBaselineFailed() {
    return this.baselineRunResult?.success === false;
  }
}
