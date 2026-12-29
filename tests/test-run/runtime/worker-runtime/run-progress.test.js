import { jutest } from "jutest-stable";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { RunProgress } from "#test-run/runtime/worker-runtime/run-progress";

let { Types } = TestNode;
let location = { file: "/project/user.test.js", line: 5, column: 3 };
let fileNode = TestNode.fromFile("/project/user.test.js");
let suiteNode = { type: Types.suite, id: "suite", parentId: fileNode.id, name: "User", fullName: "User", tags: {}, location };
let testNode = { type: Types.test, id: "first", parentId: "suite", name: "saves", fullName: "User saves", tags: {}, location };
let testTree = [fileNode, suiteNode, testNode].reduce(TestTree.addNode, TestTree.empty());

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
      let progress = startNodes([fileNode, suiteNode, testNode]);
      t.equal(progress.currentNode, testNode);

      endNode(progress, testNode);
      t.equal(progress.currentNode, suiteNode);
    });

    s.test("returns null when nothing is running", t => {
      t.equal(startNodes([]).currentNode, null);
    });
  });

  s.describe("#buildInterruptionEvents", s => {
    s.test("fails running nodes from innermost to outermost before reporting the error", t => {
      let events = startNodes([fileNode, suiteNode, testNode]).buildInterruptionEvents({ reason: "Runtime crashed" });
      let nodeResults = events.slice(0, -1).map(({ payload }) => payload.nodeResult);

      t.same(nodeResults.map(({ node }) => node), [testNode, suiteNode, fileNode]);
      t.same(nodeResults.map(({ status }) => status), ['failed', 'failed', 'failed']);
      t.same(nodeResults.map(({ errors }) => errors.length), [1, 0, 0]);
      t.equal(events.at(-1).type, RuntimeEvents.Types.error);
    });

    s.test("describes running nodes and points errors to their locations", t => {
      let cases = [
        { nodes: [fileNode], name: "/project/user.test.js", stack: "    at /project/user.test.js" },
        { nodes: [fileNode, suiteNode], name: "User", stack: "    at /project/user.test.js:5:3" },
        { nodes: [fileNode, suiteNode, testNode], name: "User saves", stack: "    at /project/user.test.js:5:3" },
      ];

      for (let { nodes, name, stack } of cases) {
        let events = startNodes(nodes).buildInterruptionEvents({ reason: "Runtime timed out after 100ms" });
        let [nodeError] = events[0].payload.nodeResult.errors;
        let { title, error } = events.at(-1).payload;

        t.equal(title, `Run stopped while running "${name}"`);
        t.equal(error.header, "Error: Runtime timed out after 100ms");
        t.equal(error.stack, stack);
        t.same(nodeError, error);
      }
    });

    s.test("describes loading file and points error to it", t => {
      let progress = new RunProgress();
      progress.processRuntimeEvent(RuntimeEvents.fileLoadStart("/project/first.test.js"));
      progress.processRuntimeEvent(RuntimeEvents.fileLoadStart("/project/second.test.js"));

      let [{ payload }] = progress.buildInterruptionEvents({ reason: "Runtime timed out after 100ms" });

      t.equal(payload.title, "Run stopped while loading /project/second.test.js");
      t.equal(payload.error.stack, "    at /project/second.test.js");
    });

    s.test("describes interruptions outside of files and nodes", t => {
      let [loadingEvent] = new RunProgress().buildInterruptionEvents({ reason: "Runtime crashed" });
      let [idleEvent] = startNodes([]).buildInterruptionEvents({ reason: "Runtime crashed" });

      t.equal(loadingEvent.payload.title, "Run stopped while loading test files");
      t.equal(loadingEvent.payload.error.stack, null);
      t.equal(idleEvent.payload.title, "Run stopped before finishing");
      t.equal(idleEvent.payload.error.stack, null);
    });

    s.test("reports original cause of the interruption", t => {
      let events = startNodes([fileNode, testNode]).buildInterruptionEvents({ reason: "Runtime crashed", cause: new Error("oops") });
      let [nodeError] = events[0].payload.nodeResult.errors;

      t.equal(nodeError.message, "Runtime crashed");
      t.equal(events.at(-1).payload.error.message, "oops");
    });
  });
});
