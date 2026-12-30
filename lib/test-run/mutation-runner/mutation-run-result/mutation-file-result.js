import { TestNodeResult } from "#test-run/data/test-node-result";

export class MutationFileResult {
  errors = [];
  cases = [];

  constructor({ file }) {
    this.file = file;
  }

  get hasErrors() {
    return [this, ...this.cases].some(({ errors }) => errors.length > 0);
  }

  get neverFailedTests() {
    let testResults = this.cases.flatMap(({ caseResult }) => Object.values(caseResult?.runResult.testResults ?? {}));
    let failedTestIds = new Set(testResults.filter(TestNodeResult.isFailed).map(({ node }) => node.id));
    let neverFailedTests = testResults
      .filter(TestNodeResult.isPassed)
      .map(({ node }) => node)
      .filter(({ id }) => !failedTestIds.has(id));

    return [...new Map(neverFailedTests.map(node => [node.id, node])).values()];
  }
}
