import { runTestNode } from "#runtime/run-test-node/index";
import { RuntimeEvents } from "#runtime/runtime-events/index";
import { loadTestPlan } from "#runtime/test-plan/index";
import { TestNode, TestTree } from "#runtime/test-tree/index";

export class Runtime {
  async run(runManifest) {
    let testPlan = await loadTestPlan({ runManifest, onLoadError: logLoadError });

    for (let rootNode of TestTree.findRoots(testPlan.testTree)) {
      await runTestNode(testPlan, rootNode, { onEvent: logTestResult });
    }
  }
}

function logLoadError(file, error) {
  console.log(`${file}: failed to load`);
  console.log(error);
}

function logTestResult({ type, payload }) {
  if (type !== RuntimeEvents.Types.testEnd || !TestNode.isTest(payload.testResult.node)) {
    return;
  }

  let { node, status, errors } = payload.testResult;
  console.log(`${node.fullName}: ${status}`);

  for (let { header, stack } of errors) {
    console.log(stack ? `${header}\n${stack}` : header);
  }
}
