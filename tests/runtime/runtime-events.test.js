import { jutest } from "jutest";
import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNode, TestTree } from "#runtime/test-tree/index";
import { AssertionFailure, AssertionFailedError, AssertionFailureSerializer } from "#assertions/failures/index";

let fileNode = TestNode.fromFile("/project/user.test.js");

jutest.describe("RuntimeEvents", s => {
  s.describe("::sourceOverrideLoaded", s => {
    s.test("builds event with file", t => {
      t.same(RuntimeEvents.sourceOverrideLoaded("/project/user.js"), {
        type: RuntimeEvents.Types.sourceOverrideLoaded,
        payload: { file: "/project/user.js" },
      });
    });
  });

  s.describe("::fileLoadStart", s => {
    s.test("builds event with file", t => {
      t.same(RuntimeEvents.fileLoadStart("/project/user.test.js"), {
        type: RuntimeEvents.Types.fileLoadStart,
        payload: { file: "/project/user.test.js" },
      });
    });
  });

  s.describe("::testTreeReady", s => {
    s.test("builds event with test tree and file load durations", t => {
      let testTree = TestTree.addNode(TestTree.empty(), fileNode);
      let fileLoadDurations = { [fileNode.id]: 15 };

      t.same(RuntimeEvents.testTreeReady(testTree, fileLoadDurations), {
        type: RuntimeEvents.Types.testTreeReady,
        payload: { testTree, fileLoadDurations },
      });
    });

    s.test("builds event that can be passed between workers", t => {
      let event = RuntimeEvents.testTreeReady(TestTree.addNode(TestTree.empty(), fileNode), { [fileNode.id]: 15 });
      t.same(structuredClone(event), event);
    });
  });

  s.describe("::nodeStart", s => {
    s.test("builds event with node", t => {
      t.same(RuntimeEvents.nodeStart(fileNode), {
        type: RuntimeEvents.Types.nodeStart,
        payload: { node: fileNode },
      });
    });
  });

  s.describe("::nodeEnd", s => {
    s.test("builds event with node result", t => {
      let nodeResult = { status: 'passed', node: fileNode };

      t.same(RuntimeEvents.nodeEnd(nodeResult), {
        type: RuntimeEvents.Types.nodeEnd,
        payload: { nodeResult },
      });
    });
  });

  s.describe("::error", s => {
    s.test("builds event with title and serialized error", t => {
      let error = new TypeError("oops");

      t.same(RuntimeEvents.error("File test.js failed to load", error), {
        type: RuntimeEvents.Types.error,
        payload: {
          title: "File test.js failed to load",
          error: AssertionFailureSerializer.serializeErrorWithFailure(error),
        },
      });
    });

    s.test("keeps assertion failure of assertion failed errors", t => {
      let failure = AssertionFailure.comparison({ operator: 'same', actual: 1, expected: 2 });
      let { payload } = RuntimeEvents.error("Unhandled rejection", new AssertionFailedError({ failure }));

      t.same(payload.error.assertionFailure, AssertionFailureSerializer.serializeFailure(failure));
    });

    s.test("uses null error when no cause is given", t => {
      let { payload } = RuntimeEvents.error("Runtime crashed");

      t.same(payload, { title: "Runtime crashed", error: null });
    });

    s.test("builds event that can be passed between workers", t => {
      let failure = AssertionFailure.comparison({ operator: 'same', actual: { a: 1 }, expected: { a: 2 } });
      let event = RuntimeEvents.error("Unhandled rejection", new AssertionFailedError({ failure }));

      t.same(structuredClone(event), event);
    });
  });
});
