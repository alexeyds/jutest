import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";

export class MutationCaseResult {
  constructor({ mutationCase, runResult, baselineRunResult }) {
    this.case = mutationCase;
    this.runResult = runResult;
    this.baselineTestCount = countBaselineTests(mutationCase, { runResult, baselineRunResult });
    this.failedTestGroups = groupFailedTests(runResult);
    this.runtimeErrorGroups = groupRuntimeErrors(runResult);
    this.notLoadedSourceOverrides = findNotLoadedSourceOverrides(mutationCase, runResult);
  }

  get file() {
    return this.case.file;
  }

  get title() {
    return this.case.title;
  }

  get lineNumber() {
    return this.case.lineNumber;
  }

  get sourceOverrides() {
    return this.case.sourceOverrides;
  }

  get fileCaseCount() {
    return this.case.fileCaseCount;
  }

  get failedTestResults() {
    return Object.values(this.runResult.testResults).filter(TestNodeResult.isFailed);
  }

  get testCounts() {
    return this.runResult.testCounts;
  }

  get notRunTestCount() {
    let { passed, failed } = this.testCounts;
    return Math.max(0, this.baselineTestCount - passed - failed);
  }

  get hasFailedTests() {
    return this.testCounts.failed > 0;
  }
}

function countBaselineTests({ testFiles }, { runResult, baselineRunResult }) {
  let tests = testFiles.flatMap(({ file, lines }) => {
    let areTestsSelectedByRun = lines.length > 0 && TestTree.findNode(runResult.testTree, file) !== null;
    return findTestsInFile(areTestsSelectedByRun ? runResult : baselineRunResult, file);
  });

  return tests.filter(({ id }) => !isSkippedIn(baselineRunResult, id)).length;
}

function findTestsInFile({ testTree }, file) {
  let fileNode = TestTree.findNode(testTree, file);
  return fileNode ? TestTree.findDescendants(testTree, fileNode).filter(TestNode.isTest) : [];
}

function isSkippedIn({ testResults }, testId) {
  let testResult = testResults[testId];
  return testResult !== undefined && TestNodeResult.isSkipped(testResult);
}

function groupFailedTests({ testResults }) {
  let failedTests = Object.values(testResults).filter(TestNodeResult.isFailed);
  let testsByError = Map.groupBy(failedTests, ({ errors }) => summarizeError(errors[0]));

  let groups = [...testsByError].map(([error, results]) => ({
    error,
    isAssertionFailure: isAssertionFailure(results[0].errors[0]),
    tests: results.map(({ node }) => node),
  }));

  return [
    ...groups.filter(group => group.isAssertionFailure),
    ...groups.filter(group => !group.isAssertionFailure),
  ];
}

function groupRuntimeErrors({ errors }) {
  let runtimeErrorsByCause = Map.groupBy(errors, ({ error }) => error && JSON.stringify([error.header, error.stack]));

  return [...runtimeErrorsByCause.values()].map(runtimeErrors => ({
    error: runtimeErrors[0].error,
    titles: runtimeErrors.map(({ title }) => title),
  }));
}

function findNotLoadedSourceOverrides({ sourceOverrides }, { loadedSourceOverrides }) {
  return Object.keys(sourceOverrides).filter(file => !loadedSourceOverrides.includes(file));
}

function summarizeError(error) {
  return isAssertionFailure(error) ? 'AssertionFailedError' : error.header.split('\n')[0];
}

function isAssertionFailure({ assertionFailure }) {
  return assertionFailure !== null;
}
