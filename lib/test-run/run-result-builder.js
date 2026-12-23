import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNodeResult } from "#runtime/test-node-result";
import { TestNode, TestTree } from "#runtime/test-tree/index";

export class RunResultBuilder {
  success = true;
  testTree = TestTree.empty();
  nodeResults = {};
  testResults = {};
  errors = [];
  fileLoadDurations = {};
  loadedSourceOverrides = [];

  get testCounts() {
    let total = Object.values(this.testTree.nodes).filter(TestNode.isTest).length;
    let results = Object.values(this.testResults);

    return {
      total,
      passed: results.filter(TestNodeResult.isPassed).length,
      failed: results.filter(TestNodeResult.isFailed).length,
      skipped: results.filter(TestNodeResult.isSkipped).length,
      notRun: total - results.length,
    };
  }

  processRuntimeEvent({ type, payload }) {
    switch (type) {
      case RuntimeEvents.Types.sourceOverrideLoaded:
        this.loadedSourceOverrides.push(payload.file);
        break;
      case RuntimeEvents.Types.testTreeReady:
        this.#mergeTestTree(payload);
        break;
      case RuntimeEvents.Types.nodeEnd:
        this.#addNodeResult(payload.nodeResult);
        break;
      case RuntimeEvents.Types.error:
        this.#addError(payload);
        break;
    }
  }

  finish({ duration }) {
    return {
      success: this.success,
      duration,
      testCounts: this.testCounts,
      testTree: this.testTree,
      nodeResults: this.nodeResults,
      testResults: this.testResults,
      errors: this.errors,
      fileLoadDurations: this.fileLoadDurations,
      loadedSourceOverrides: this.loadedSourceOverrides,
    };
  }

  #mergeTestTree({ testTree, fileLoadDurations }) {
    this.testTree = TestTree.merge(this.testTree, testTree);
    this.fileLoadDurations = { ...this.fileLoadDurations, ...fileLoadDurations };
  }

  #addNodeResult(nodeResult) {
    let { node } = nodeResult;

    this.nodeResults[node.id] = nodeResult;

    if (TestNode.isTest(node)) {
      this.testResults[node.id] = nodeResult;
    }

    if (TestNodeResult.isFailed(nodeResult)) {
      this.success = false;
    }
  }

  #addError(error) {
    this.errors.push(error);
    this.success = false;
  }
}
