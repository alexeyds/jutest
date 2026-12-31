import { TestNodeResult } from "#test-run/data/test-node-result";

export class MutationFileResult {
  caseResults = [];

  constructor({ file }) {
    this.file = file;
  }

  get areAllCasesRun() {
    return this.caseResults.every(({ fileCaseCount }) => fileCaseCount === this.caseResults.length);
  }

  get neverFailedTests() {
    let testResults = this.caseResults.flatMap(({ runResult }) => Object.values(runResult.testResults));
    let failedTestIds = new Set(testResults.filter(TestNodeResult.isFailed).map(({ node }) => node.id));
    let neverFailedTests = testResults
      .filter(TestNodeResult.isPassed)
      .map(({ node }) => node)
      .filter(({ id }) => !failedTestIds.has(id));

    return [...new Map(neverFailedTests.map(node => [node.id, node])).values()];
  }
}
