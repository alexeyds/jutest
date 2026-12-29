import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestTree } from "#test-run/data/test-tree/index";
import { shortenPaths } from "#reporters/presenters/shorten-paths";

export class RerunnableLocationsReporter {
  #context;

  constructor(context) {
    this.#context = context;
  }

  onRunEnd({ testResults, testTree }) {
    let failedTests = Object.values(testResults).filter(TestNodeResult.isFailed);

    if (failedTests.length === 0) {
      return;
    }

    let testsByFile = Map.groupBy(failedTests, ({ node }) => findTestFile(testTree, node));
    let lines = [...testsByFile].map(([file, tests]) => this.#presentRerunCommand(file, tests));

    this.#context.output.write(`Failed tests:\n\n${lines.join('\n')}\n\n`);
  }

  #presentRerunCommand(file, tests) {
    let { output, runCommand } = this.#context;
    let command = output.style('red', `${runCommand} ${shortenPaths(file, this.#context)}${presentLines(file, tests)}`);
    let comment = output.style('cyan', `# ${tests.length} failed`);

    return `${command} ${comment}`;
  }
}

function presentLines(file, tests) {
  let locations = tests.map(({ node }) => node.location);

  if (!locations.every(location => location?.file === file)) {
    return '';
  }

  let lines = new Set(locations.map(({ line }) => line));
  return `:${[...lines].sort((a, b) => a - b).join(',')}`;
}

function findTestFile(testTree, node) {
  let [fileNode] = TestTree.findAncestors(testTree, node);
  return fileNode.name;
}
