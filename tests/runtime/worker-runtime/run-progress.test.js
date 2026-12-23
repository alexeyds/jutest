import { jutest } from "jutest";
import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNodeResult } from "#runtime/test-node-result";
import { TestNode, TestTree } from "#runtime/test-tree/index";
import { RunProgress } from "#runtime/worker-runtime/run-progress";

let { Types } = TestNode;
let location = { file: "/project/user.test.js", line: 5, column: 3 };
let fileNode = TestNode.fromFile("/project/user.test.js");
let suiteNode = { type: Types.suite, id: "suite", parentId: fileNode.id, name: "User", fullName: "User", tags: {}, location };
let firstTest = { type: Types.test, id: "first", parentId: "suite", name: "saves", fullName: "User saves", tags: {}, location };
let secondTest = { ...firstTest, id: "second", name: "loads", fullName: "User loads" };
let testTree = [fileNode, suiteNode, firstTest, secondTest].reduce(TestTree.addNode, TestTree.empty());

function startNodes(nodes) {
  let progress = new RunProgress();
  progress.processRuntimeEvent(RuntimeEvents.testTreeReady(testTree, {}));
  nodes.forEach(node => progress.processRuntimeEvent(RuntimeEvents.nodeStart(node)));

  return progress;
}

function endNode(progress, node) {
  progress.processRuntimeEvent(RuntimeEvents.nodeEnd(TestNodeResult.passed(node, { duration: 1 })));
}

jutest.describe("RunProgress", s => {
  s.describe("#isLoading", s => {
    s.test("is true until test tree is ready", t => {
      t.equal(new RunProgress().isLoading, true);
      t.equal(startNodes([]).isLoading, false);
    });
  });

  s.describe("#currentNode", s => {
    s.test("returns innermost running node", t => {
      let progress = startNodes([fileNode, suiteNode, firstTest]);
      t.equal(progress.currentNode, firstTest);

      endNode(progress, firstTest);
      t.equal(progress.currentNode, suiteNode);
    });

    s.test("returns null when nothing is running", t => {
      t.equal(startNodes([]).currentNode, null);
    });
  });

  s.describe("#buildInterruptionEvents", s => {
    s.test("fails running nodes from innermost to outermost before reporting the error", t => {
      let events = startNodes([fileNode, suiteNode, firstTest]).buildInterruptionEvents({ reason: "Runtime crashed" });
      let nodeResults = events.slice(0, -1).map(({ payload }) => payload.nodeResult);

      t.same(nodeResults.map(({ node }) => node), [firstTest, suiteNode, fileNode]);
      t.same(nodeResults.map(({ status }) => status), ['failed', 'failed', 'failed']);
      t.same(nodeResults.map(({ errors }) => errors.length), [1, 0, 0]);
      t.equal(events.at(-1).type, RuntimeEvents.Types.error);
    });

    s.test("points error of the current node to its location", t => {
      let [{ payload }] = startNodes([fileNode, suiteNode, firstTest]).buildInterruptionEvents({ reason: "Runtime crashed" });
      let [error] = payload.nodeResult.errors;

      t.equal(error.message, "Runtime crashed while running this test");
      t.equal(error.stack, "    at /project/user.test.js:5:3");
    });

    s.test("describes any type of running node", t => {
      let cases = [
        { nodes: [fileNode], type: 'file', fullName: fileNode.fullName },
        { nodes: [fileNode, suiteNode], type: 'suite', fullName: "User" },
      ];

      for (let { nodes, type, fullName } of cases) {
        let events = startNodes(nodes).buildInterruptionEvents({ reason: "Runtime stopped responding" });

        t.equal(events[0].payload.nodeResult.errors[0].message, `Runtime stopped responding while running this ${type}`);
        t.equal(events.at(-1).payload.title, `Runtime stopped responding while running "${fullName}", 2 tests did not run`);
      }
    });

    s.test("describes interruptions outside of running nodes", t => {
      let [loadingEvent] = new RunProgress().buildInterruptionEvents({ reason: "Runtime crashed" });
      let [idleEvent] = startNodes([]).buildInterruptionEvents({ reason: "Runtime crashed" });

      t.equal(loadingEvent.payload.title, "Runtime crashed while loading test files");
      t.equal(idleEvent.payload.title, "Runtime crashed before finishing the run, 2 tests did not run");
    });

    s.test("does not mention tests that did not run when all of them started", t => {
      let progress = startNodes([fileNode, suiteNode, firstTest]);
      endNode(progress, firstTest);
      progress.processRuntimeEvent(RuntimeEvents.nodeStart(secondTest));

      t.equal(progress.buildInterruptionEvents({ reason: "Runtime crashed" }).at(-1).payload.title, 'Runtime crashed while running "User loads"');
    });

    s.test("keeps cause of the interruption", t => {
      let [{ payload }] = new RunProgress().buildInterruptionEvents({ reason: "Runtime crashed", cause: new Error("oops") });
      t.equal(payload.error.message, "oops");
    });
  });
});
