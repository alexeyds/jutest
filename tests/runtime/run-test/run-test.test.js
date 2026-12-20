import { jutest } from "jutest";
import { Assertions } from "#assertions/index";
import { Spec } from "#jutest/spec/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { runTest } from "#runtime/run-test";
import { TestNode } from "#runtime/test-node/index";
import { CallSite } from "#utils/call-site";

function createTestNode(body, { setups, teardowns, tags }={}) {
  let scope = new SpecScope({ setups, teardowns, tags });
  let spec = Spec.test({ name: "my test", body, callSite: new CallSite(), scope });
  return TestNode.file("/project/my.test.js").addChildSpec(spec);
}

jutest.describe("runTest", s => {
  s.test("passes assertions to test body", async t => {
    let receivedAssertions;

    await runTest(createTestNode(assertions => { receivedAssertions = assertions; }));

    t.assert(receivedAssertions instanceof Assertions);
  });

  s.test("returns passed result when body succeeds", async t => {
    let result = await runTest(createTestNode(() => {}));

    t.same(result, { status: 'passed' });
  });

  s.test("returns failed result with the thrown error", async t => {
    let error = new Error("test body failed");
    let result = await runTest(createTestNode(() => { throw error; }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
  });

  s.test("returns failed result when async body rejects", async t => {
    let error = new Error("test body failed");
    let result = await runTest(createTestNode(async () => { throw error; }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
  });

  s.test("runs setups in order, then body, then teardowns in reversed order", async t => {
    let calls = [];

    await runTest(createTestNode(() => { calls.push("body"); }, {
      setups: [async () => { calls.push("setup 1"); }, () => { calls.push("setup 2"); }],
      teardowns: [() => { calls.push("teardown 1"); }, async () => { calls.push("teardown 2"); }],
    }));

    t.same(calls, ["setup 1", "setup 2", "body", "teardown 2", "teardown 1"]);
  });

  s.test("passes merged setup results to setups, body and teardowns", async t => {
    let received = {};

    await runTest(createTestNode((_, assigns) => { received.body = assigns; }, {
      setups: [
        () => ({ user: { name: "John" } }),
        async assigns => {
          received.setup = assigns;
          return { user: { age: 30 } };
        },
      ],
      teardowns: [assigns => { received.teardown = assigns; }],
    }));

    t.same(received.setup, { user: { name: "John" } });
    t.same(received.body, { user: { name: "John", age: 30 } });
    t.same(received.teardown, { user: { name: "John", age: 30 } });
  });

  s.test("ignores setup results that are not plain objects", async t => {
    let receivedAssigns;

    await runTest(createTestNode((_, assigns) => { receivedAssigns = assigns; }, {
      setups: [() => ({ a: 1 }), () => 5, () => [1]],
    }));

    t.same(receivedAssigns, { a: 1 });
  });

  s.test("passes tags to setups and teardowns", async t => {
    let receivedTags = [];

    await runTest(createTestNode(() => {}, {
      tags: { type: "api" },
      setups: [(_, { tags }) => { receivedTags.push(tags); }],
      teardowns: [(_, tags) => { receivedTags.push(tags); }],
    }));

    t.same(receivedTags, [{ type: "api" }, { type: "api" }]);
  });

  s.test("skips remaining setups and body but runs teardowns when setup fails", async t => {
    let error = new Error("setup failed");
    let calls = [];

    let result = await runTest(createTestNode(() => { calls.push("body"); }, {
      setups: [() => { throw error; }, () => { calls.push("setup 2"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
    t.same(calls, ["teardown"]);
  });

  s.test("fails when teardown throws and still runs remaining teardowns", async t => {
    let error = new Error("teardown failed");
    let calls = [];

    let result = await runTest(createTestNode(() => {}, {
      teardowns: [() => { calls.push("teardown 1"); }, () => { throw error; }],
    }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
    t.same(calls, ["teardown 1"]);
  });

  s.test("returns body error when both body and teardown throw", async t => {
    let bodyError = new Error("body failed");

    let result = await runTest(createTestNode(() => { throw bodyError; }, {
      teardowns: [() => { throw new Error("teardown failed"); }],
    }));

    t.equal(result.error, bodyError);
  });

  s.test("runs cleanups in reversed order after teardowns", async t => {
    let calls = [];

    await runTest(createTestNode(() => { calls.push("body"); }, {
      setups: [
        (_, { onCleanup }) => {
          onCleanup(() => { calls.push("cleanup 1"); });
          onCleanup(async () => { calls.push("cleanup 2"); });
        },
        (_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup 3"); }); },
      ],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.same(calls, ["body", "teardown", "cleanup 3", "cleanup 2", "cleanup 1"]);
  });

  s.test("runs only cleanups registered before setup failed", async t => {
    let error = new Error("setup failed");
    let calls = [];

    let result = await runTest(createTestNode(() => {}, {
      setups: [
        (_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup 1"); }); },
        (_, { onCleanup }) => {
          onCleanup(() => { calls.push("cleanup 2"); });
          throw error;
        },
        (_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup 3"); }); },
      ],
    }));

    t.equal(result.error, error);
    t.same(calls, ["cleanup 2", "cleanup 1"]);
  });

  s.test("fails when cleanup throws and still runs remaining cleanups", async t => {
    let error = new Error("cleanup failed");
    let calls = [];

    let result = await runTest(createTestNode(() => {}, {
      setups: [(_, { onCleanup }) => {
        onCleanup(() => { calls.push("cleanup 1"); });
        onCleanup(() => { throw error; });
      }],
    }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
    t.same(calls, ["cleanup 1"]);
  });
});
