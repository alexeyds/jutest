import { jutest } from "jutest";
import { RuntimeEvents } from "#runtime/index";
import { TestNode, TestTree } from "#runtime/test-tree/index";

let fileNode = TestNode.fromFile("/project/user.test.js");

jutest.describe("RuntimeEvents", s => {
  s.describe("::testTreeReady", s => {
    s.test("builds event with test tree", t => {
      let testTree = TestTree.addNode(TestTree.empty(), fileNode);

      t.same(RuntimeEvents.testTreeReady(testTree), {
        type: RuntimeEvents.Types.testTreeReady,
        payload: { testTree },
      });
    });
  });

  s.describe("::testStart", s => {
    s.test("builds event with node", t => {
      t.same(RuntimeEvents.testStart(fileNode), {
        type: RuntimeEvents.Types.testStart,
        payload: { node: fileNode },
      });
    });
  });

  s.describe("::testEnd", s => {
    s.test("builds event with test result", t => {
      let testResult = { status: 'passed', node: fileNode };

      t.same(RuntimeEvents.testEnd(testResult), {
        type: RuntimeEvents.Types.testEnd,
        payload: { testResult },
      });
    });
  });

  s.describe("::error", s => {
    s.test("builds event with title and serialized error", t => {
      let error = new Error("oops");

      t.same(RuntimeEvents.error("File test.js failed to load", error), {
        type: RuntimeEvents.Types.error,
        payload: {
          title: "File test.js failed to load",
          error: { message: "oops", stack: error.stack },
        },
      });
    });

    s.test("keeps error type in serialized stack", t => {
      let { payload } = RuntimeEvents.error("Unhandled rejection", new TypeError("oops"));

      t.match(payload.error.stack, /^TypeError: oops\n/);
    });

    s.test("drops custom error properties", t => {
      let error = Object.assign(new Error("oops"), { details: { expected: 1 } });
      let { payload } = RuntimeEvents.error("Unhandled rejection", error);

      t.same(Object.keys(payload.error), ['message', 'stack']);
    });

    s.test("uses null stack when error has no stack", t => {
      let error = new Error("oops");
      error.stack = undefined;

      let { payload } = RuntimeEvents.error("Unhandled rejection", error);

      t.same(payload.error, { message: "oops", stack: null });
    });

    s.test("serializes thrown values that are not errors", t => {
      let { payload } = RuntimeEvents.error("Unhandled rejection", "oops");

      t.same(payload.error, { message: "oops", stack: null });
    });

    s.test("uses null error when no cause is given", t => {
      let { payload } = RuntimeEvents.error("Runtime crashed");

      t.same(payload, { title: "Runtime crashed", error: null });
    });

    s.test("builds event that can be passed between workers", t => {
      let event = RuntimeEvents.error("Unhandled rejection", new TypeError("oops"));

      t.same(structuredClone(event), event);
    });
  });
});
