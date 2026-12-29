import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestTree } from "#test-run/data/test-tree/index";
import { MutationCase } from "../mutation-case/index.js";

export class MutationCaseResult {
  constructor({ case: mutationCase, runResult }) {
    this.case = mutationCase;
    this.runResult = runResult;
  }

  get success() {
    return this.runResult.errors.length === 0
      && this.mutatedFiles.every(({ isLoaded }) => isLoaded)
      && this.testFiles.every(({ listedTests }) => listedTests.every(({ hasFailed }) => hasFailed));
  }

  get mutatedFiles() {
    let { loadedSourceOverrides } = this.runResult;
    return Object.keys(this.case.sourceOverrides).map(file => ({ file, isLoaded: loadedSourceOverrides.includes(file) }));
  }

  get testFiles() {
    return MutationCase.listTestFiles(this.case).map(file => {
      let results = this.#findFileResults(file);
      let listedTests = this.#listTestNames(file).map(name => buildListedTest(name, results));

      return { file, results, listedTests };
    });
  }

  #listTestNames(file) {
    let fileTests = this.case.tests.filter(test => test.file === file);
    return [...new Set(fileTests.flatMap(({ names }) => names))];
  }

  #findFileResults(file) {
    let { testTree, testResults } = this.runResult;

    return Object.values(testResults).filter(({ node }) => {
      let [fileNode] = TestTree.findAncestors(testTree, node);
      return fileNode.name === file;
    });
  }
}

function buildListedTest(name, fileResults) {
  let results = fileResults.filter(({ node }) => node.fullName === name);
  let hasFailed = results.length > 0 && results.every(TestNodeResult.isFailed);

  return { name, results, hasFailed };
}
