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
    logResult(node, await runTest(testPlan.definitions[node.id]));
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

function logResult(node, result) {
  console.log(`${node.fullName}: ${result.status}`);

  if (result.error) {
    console.log(result.error);
  }
}
