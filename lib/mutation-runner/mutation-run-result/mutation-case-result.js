import { TestNodeResult } from "#runtime/test-node-result";
import { TestTree } from "#runtime/test-tree/index";

export class MutationCaseResult {
  constructor({ case: mutationCase, runResult }) {
    this.case = mutationCase;
    this.runResult = runResult;
  }

  get success() {
    return this.runResult.errors.length === 0
      && this.unloadedFiles.length === 0
      && this.listedTests.every(hasDetectedMutation);
  }

  get listedTests() {
    return this.case.tests.flatMap(({ file, names }) => {
      let fileResults = this.#findFileResults(file);
      return names.map(name => ({ file, name, results: fileResults.filter(({ node }) => node.fullName === name) }));
    });
  }

  get unloadedFiles() {
    let { loadedSourceOverrides } = this.runResult;
    return Object.keys(this.case.sourceOverrides).filter(file => !loadedSourceOverrides.includes(file));
  }

  #findFileResults(file) {
    let { testTree, testResults } = this.runResult;

    return Object.values(testResults).filter(({ node }) => {
      let [fileNode] = TestTree.findAncestors(testTree, node);
      return fileNode.name === file;
    });
  }
}

function hasDetectedMutation({ results }) {
  return results.length > 0 && results.every(TestNodeResult.isFailed);
}
