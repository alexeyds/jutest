import { TestNodeResult } from "#test-run/data/test-node-result";
import { presentNumberedList } from "#reporters/presenters/numbered-list";
import { shortenPaths } from "#reporters/presenters/shorten-paths";

export class SkippedTestsReporter {
  #context;

  constructor(context) {
    this.#context = context;
  }

  onRunEnd({ testResults }) {
    let skippedTests = Object.values(testResults).filter(TestNodeResult.isSkipped);

    if (skippedTests.length === 0) {
      return;
    }

    let items = skippedTests.map(({ node }) => ({
      title: node.fullName,
      details: node.location && this.#presentLocation(node.location),
    }));

    this.#context.output.write(presentNumberedList('Skipped', items));
  }

  #presentLocation({ file, line }) {
    return this.#context.output.style('cyan', `at ${shortenPaths(file, this.#context)}:${line}`);
  }
}
