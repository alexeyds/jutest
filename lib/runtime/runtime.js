import { runTest } from "#runtime/run-test";
import { loadTestPlan } from "#runtime/test-plan/index";
import { TestNode, TestTree } from "#runtime/test-tree/index";

export class Runtime {
  async run(runManifest) {
    let testPlan = await loadTestPlan({ runManifest, onLoadError: logLoadError });

    for (let rootNode of TestTree.findRoots(testPlan.testTree)) {
      await runNode(testPlan, rootNode);
    }
  }
}

async function runNode(testPlan, node) {
  if (TestNode.isTest(node)) {
    logResult(await runTest(node, testPlan.definitions[node.id]));
    return;
  }

  for (let childNode of TestTree.findChildren(testPlan.testTree, node)) {
    await runNode(testPlan, childNode);
  }
}

function logLoadError(file, error) {
  console.log(`${file}: failed to load`);
  console.log(error);
}

function logResult({ node, status, errors }) {
  console.log(`${node.fullName}: ${status}`);

  for (let { header, stack } of errors) {
    console.log(stack ? `${header}\n${stack}` : header);
  }
}
