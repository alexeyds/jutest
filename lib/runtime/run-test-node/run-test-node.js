import { RuntimeEvents } from "#runtime/runtime-events/index";
import { TestNodeResult } from "#runtime/test-node-result/index";
import { TestNode, TestTree } from "#runtime/test-tree/index";
import { runTest } from "./run-test.js";

export async function runTestNode(testPlan, node, { onEvent=() => {}, defaultTimeout }={}) {
  let options = { onEvent, defaultTimeout };

  onEvent(RuntimeEvents.testStart(node));

  let result = TestNode.isTest(node)
    ? await runTest(node, testPlan.definitions[node.id], { defaultTimeout })
    : await runChildNodes(testPlan, node, options);

  onEvent(RuntimeEvents.testEnd(result));

  return result;
}

async function runChildNodes(testPlan, node, options) {
  let startedAt = performance.now();
  let childResults = [];

  for (let childNode of TestTree.findChildren(testPlan.testTree, node)) {
    childResults.push(await runTestNode(testPlan, childNode, options));
  }

  let duration = performance.now() - startedAt;

  return combineChildResults(node, childResults, duration);
}

function combineChildResults(node, childResults, duration) {
  if (childResults.some(TestNodeResult.isFailed)) {
    return TestNodeResult.failed(node, { duration });
  } else if (childResults.length > 0 && childResults.every(TestNodeResult.isSkipped)) {
    return TestNodeResult.skipped(node);
  } else {
    return TestNodeResult.passed(node, { duration });
  }
}
