import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { originalTimers } from "#utils/original-timers";
import { runTest } from "./run-test.js";

export async function runTestNode(testPlan, node, { onEvent=() => {}, testTimeout }={}) {
  let options = { onEvent, testTimeout };

  onEvent(RuntimeEvents.nodeStart(node));

  let result = TestNode.isTest(node)
    ? await runTest(node, testPlan.definitions[node.id], { testTimeout })
    : await runChildNodes(testPlan, node, options);

  onEvent(RuntimeEvents.nodeEnd(result));

  return result;
}

async function runChildNodes(testPlan, node, options) {
  let startedAt = originalTimers.now();
  let childResults = [];

  for (let childNode of TestTree.findChildren(testPlan.testTree, node)) {
    childResults.push(await runTestNode(testPlan, childNode, options));
  }

  let duration = originalTimers.now() - startedAt;

  return combineChildResults(node, childResults, duration);
}

function combineChildResults(node, childResults, duration) {
  if (childResults.some(TestNodeResult.isFailed)) {
    return TestNodeResult.failed(node, { duration });
  } else if (childResults.every(TestNodeResult.isSkipped)) {
    return TestNodeResult.skipped(node);
  } else {
    return TestNodeResult.passed(node, { duration });
  }
}
