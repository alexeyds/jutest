import { TestNode } from "#test-run/data/test-tree/index";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";

let STATUS_SYMBOLS = {
  passed: '.',
  failed: 'F',
  skipped: '*',
};

export class ProgressReporter {
  #output;

  constructor({ output }) {
    this.#output = output;
  }

  onTestNodeEnd({ node, status }) {
    if (TestNode.isTest(node)) {
      this.#output.write(this.#output.style(STATUS_COLORS[status], STATUS_SYMBOLS[status]));
    }
  }

  onRunEnd({ testCounts }) {
    if (testCounts.total > testCounts.notRun) {
      this.#output.write("\n\n");
    }
  }
}
