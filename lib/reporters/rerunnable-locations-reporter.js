import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestTree } from "#test-run/data/test-tree/index";
import { presentRerunCommand } from "#reporters/presenters/rerun-command";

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
    let commands = [...testsByFile].map(([file, tests]) => (
      presentRerunCommand({ file, lines: findLines(file, tests), comment: `${tests.length} failed` }, this.#context)
    ));

    this.#context.output.write(`Failed tests:\n\n${commands.join('\n')}\n\n`);
  }
}

function findLines(file, tests) {
  let locations = tests.map(({ node }) => node.location);
  let areAllDeclaredInFile = locations.every(location => location?.file === file);

  return areAllDeclaredInFile ? locations.map(({ line }) => line) : [];
}

function findTestFile(testTree, node) {
  let [fileNode] = TestTree.findAncestors(testTree, node);
  return fileNode.name;
}
