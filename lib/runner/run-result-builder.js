import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNodeResult } from "#runtime/test-node-result";
import { TestNode, TestTree } from "#runtime/test-tree/index";

export class RunResultBuilder {
  success = true;
  testCounts = { total: 0, passed: 0, failed: 0, skipped: 0 };
  testTree = TestTree.empty();
  nodeResults = {};
  testResults = {};
  errors = [];
  fileLoadDurations = {};

  processRuntimeEvent({ type, payload }) {
    switch (type) {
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
    };
  }

  #mergeTestTree({ testTree, fileLoadDurations }) {
    this.testTree = TestTree.merge(this.testTree, testTree);
    this.fileLoadDurations = { ...this.fileLoadDurations, ...fileLoadDurations };
  }

  #addNodeResult(nodeResult) {
    let { node, status } = nodeResult;

    this.nodeResults[node.id] = nodeResult;

    if (TestNode.isTest(node)) {
      this.testResults[node.id] = nodeResult;
      this.testCounts.total += 1;
      this.testCounts[status] += 1;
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
