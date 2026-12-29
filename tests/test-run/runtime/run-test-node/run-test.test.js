import sinon from "sinon";
import { jutest } from "jutest-stable";
import { Assertions } from "#assertions/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { runTest } from "#test-run/runtime/run-test-node/index";
import { TestNode } from "#test-run/data/test-tree/index";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { Spec } from "#jutest/spec/index";
import { AssertionFailureSerializer } from "#assertions/failures/index";
import { CallSite } from "#utils/call-site";

let spec = Spec.test({ name: "my test", body: () => {}, callSite: new CallSite() });
let node = TestNode.fromSpec(spec, { id: "/project/user.test.js#0", parentId: "/project/user.test.js", fullScope: spec.scope });

function serialized(...errors) {
  return errors.map(error => AssertionFailureSerializer.serializeErrorWithFailure(error));
}

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function createDefinition(body, scopeParams) {
  return { body, scope: new SpecScope(scopeParams), callSite: spec.callSite };
}

jutest.describe("runTest", s => {
  s.test("passes assertions to test body", async t => {
    let receivedAssertions;

    await runTest(node, createDefinition(assertions => { receivedAssertions = assertions; }));

    t.assert(receivedAssertions instanceof Assertions);
  });

  s.test("adds matchers from scope to default assertions", async t => {
    let receivedAssertions;
    let matcher = { name: "isValid", isAsync: false, run: () => ({ passed: true, failure: null }) };

    await runTest(node, createDefinition(assertions => { receivedAssertions = assertions; }, { matchers: [matcher] }));

    t.equal(typeof receivedAssertions.isValid, "function");
    t.equal(typeof receivedAssertions.equal, "function");
  });

  s.test("returns passed result when body succeeds", async t => {
    let result = await runTest(node, createDefinition(() => {}));

    t.same(result, TestNodeResult.passed(node, { duration: result.duration }));
  });

  s.test("measures test duration", async t => {
    let { duration } = await runTest(node, createDefinition(() => wait(10)));

    t.assert(duration >= 9);
  });

  s.test("returns failed result with the thrown error", async t => {
    let error = new Error("test body failed");
    let result = await runTest(node, createDefinition(() => { throw error; }));

    t.same(result, TestNodeResult.failed(node, { errors: [error], duration: result.duration }));
  });

  s.test("returns failed result when async body rejects", async t => {
    let error = new Error("test body failed");
    let result = await runTest(node, createDefinition(async () => { throw error; }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
  });

  s.test("runs setups in order, then body, then teardowns in reversed order", async t => {
    let calls = [];

    await runTest(node, createDefinition(() => { calls.push("body"); }, {
      setups: [async () => { calls.push("setup 1"); }, () => { calls.push("setup 2"); }],
      teardowns: [() => { calls.push("teardown 1"); }, async () => { calls.push("teardown 2"); }],
    }));

    t.same(calls, ["setup 1", "setup 2", "body", "teardown 2", "teardown 1"]);
  });

  s.test("runs before and after test assertions in order around the body", async t => {
    let calls = [];

    await runTest(node, createDefinition(() => { calls.push("body"); }, {
      setups: [() => { calls.push("setup"); }],
      beforeTestAssertions: [async () => { calls.push("before 1"); }, () => { calls.push("before 2"); }],
      afterTestAssertions: [async () => { calls.push("after 1"); }, () => { calls.push("after 2"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.same(calls, ["setup", "before 1", "before 2", "body", "after 1", "after 2", "teardown"]);
  });

  s.test("passes the same assertions and assigns to body and before and after test assertions", async t => {
    let received = [];
    let receiveArguments = (assertions, assigns) => { received.push({ assertions, assigns }); };

    await runTest(node, createDefinition(receiveArguments, {
      setups: [() => ({ a: 1 })],
      beforeTestAssertions: [receiveArguments],
      afterTestAssertions: [receiveArguments],
    }));

    t.equal(received.length, 3);
    t.assert(received[0].assertions instanceof Assertions);

    for (let { assertions, assigns } of received) {
      t.equal(assertions, received[0].assertions);
      t.same(assigns, { a: 1 });
    }
  });

  s.test("skips body and after test assertions but runs teardowns when before test assertion fails", async t => {
    let error = new Error("before test assertion failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => { calls.push("body"); }, {
      beforeTestAssertions: [() => { throw error; }, () => { calls.push("before 2"); }],
      afterTestAssertions: [() => { calls.push("after"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
    t.same(calls, ["teardown"]);
  });

  s.test("skips after test assertions when body fails", async t => {
    let error = new Error("test body failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => { throw error; }, {
      afterTestAssertions: [() => { calls.push("after"); }],
    }));

    t.same(result.errors, serialized(error));
    t.same(calls, []);
  });

  s.test("fails when after test assertion fails and still runs teardowns", async t => {
    let error = new Error("after test assertion failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => {}, {
      afterTestAssertions: [() => { throw error; }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
    t.same(calls, ["teardown"]);
  });

  s.test("passes merged setup results to setups, body and teardowns", async t => {
    let received = {};

    await runTest(node, createDefinition((_, assigns) => { received.body = assigns; }, {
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

    await runTest(node, createDefinition((_, assigns) => { receivedAssigns = assigns; }, {
      setups: [() => ({ a: 1 }), () => 5, () => [1]],
    }));

    t.same(receivedAssigns, { a: 1 });
  });

  s.test("passes tags to setups and teardowns", async t => {
    let receivedTags = [];

    await runTest(node, createDefinition(() => {}, {
      tags: { type: "api" },
      setups: [(_, { tags }) => { receivedTags.push(tags); }],
      teardowns: [(_, { tags }) => { receivedTags.push(tags); }],
    }));

    t.same(receivedTags, [{ type: "api" }, { type: "api" }]);
  });

  s.test("skips remaining setups and body but runs teardowns when setup fails", async t => {
    let error = new Error("setup failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => { calls.push("body"); }, {
      setups: [() => { throw error; }, () => { calls.push("setup 2"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
    t.same(calls, ["teardown"]);
  });

  s.test("fails when teardown throws and still runs remaining teardowns", async t => {
    let error = new Error("teardown failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => {}, {
      teardowns: [() => { calls.push("teardown 1"); }, () => { throw error; }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
    t.same(calls, ["teardown 1"]);
  });

  s.test("returns all errors in order when both body and teardown throw", async t => {
    let bodyError = new Error("body failed");
    let teardownError = new Error("teardown failed");

    let result = await runTest(node, createDefinition(() => { throw bodyError; }, {
      teardowns: [() => { throw teardownError; }],
    }));

    t.same(result.errors, serialized(bodyError, teardownError));
  });

  s.test("runs cleanups in reversed order after teardowns", async t => {
    let calls = [];

    await runTest(node, createDefinition(() => { calls.push("body"); }, {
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

    let result = await runTest(node, createDefinition(() => {}, {
      setups: [
        (_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup 1"); }); },
        (_, { onCleanup }) => {
          onCleanup(() => { calls.push("cleanup 2"); });
          throw error;
        },
        (_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup 3"); }); },
      ],
    }));

    t.same(result.errors, serialized(error));
    t.same(calls, ["cleanup 2", "cleanup 1"]);
  });

  s.test("fails when cleanup throws and still runs remaining cleanups", async t => {
    let error = new Error("cleanup failed");
    let calls = [];

    let result = await runTest(node, createDefinition(() => {}, {
      setups: [(_, { onCleanup }) => {
        onCleanup(() => { calls.push("cleanup 1"); });
        onCleanup(() => { throw error; });
      }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors, serialized(error));
    t.same(calls, ["cleanup 1"]);
  });

  s.test("fails with timeout error when body exceeds timeout tag", async t => {
    let result = await runTest(node, createDefinition(() => wait(50), { tags: { timeout: 10 } }));

    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
  });

  s.test("points timeout error to test declaration", async t => {
    let { errors: [error] } = await runTest(node, createDefinition(() => wait(50), { tags: { timeout: 10 } }));

    t.includes(error.stack, `${import.meta.filename}:${spec.callSite.location.line}`);
    t.excludes(error.stack, "lib/test-run/runtime/");
  });

  s.test("removes jutest frames from error stacks", async t => {
    function failingFunction() {
      throw new Error("oops");
    }

    let { errors } = await runTest(node, createDefinition(() => {}, {
      setups: [(_, { onCleanup }) => { onCleanup(failingFunction); }, failingFunction],
      teardowns: [failingFunction],
    }));

    t.equal(errors.length, 3);
    errors.forEach(({ stack }) => t.match(stack, /^\s+at failingFunction .+$/));
  });

  s.test("uses test timeout when timeout tag is not set", async t => {
    let result = await runTest(node, createDefinition(() => wait(50)), { testTimeout: 10 });

    t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
  });

  s.test("prefers timeout tag over test timeout", async t => {
    let result = await runTest(node, createDefinition(() => wait(20), { tags: { timeout: 1000 } }), { testTimeout: 10 });

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });

  s.test("disables timeout when it is infinite", async t => {
    let result = await runTest(node, createDefinition(() => wait(20), { tags: { timeout: Infinity } }), { testTimeout: 10 });

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });

  s.test("includes setups in timeout", async t => {
    let calls = [];

    let result = await runTest(node, createDefinition(() => { calls.push("body"); }, {
      tags: { timeout: 10 },
      setups: [() => wait(50)],
    }));

    t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
    t.same(calls, []);
  });

  s.test("includes before and after test assertions in timeout", async t => {
    for (let assertionsName of ["beforeTestAssertions", "afterTestAssertions"]) {
      let result = await runTest(node, createDefinition(() => {}, {
        tags: { timeout: 10 },
        [assertionsName]: [() => wait(50)],
      }));

      t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
    }
  });

  s.test("runs teardowns and cleanups after timeout", async t => {
    let calls = [];

    await runTest(node, createDefinition(() => wait(50), {
      tags: { timeout: 10 },
      setups: [(_, { onCleanup }) => { onCleanup(() => { calls.push("cleanup"); }); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.same(calls, ["teardown", "cleanup"]);
  });

  s.test("times out when setup installs fake timers", async t => {
    let result = await runTest(node, createDefinition(() => new Promise(() => {}), {
      tags: { timeout: 10 },
      setups: [(_, { onCleanup }) => {
        let clock = sinon.useFakeTimers();
        onCleanup(() => clock.restore());
      }],
    }));

    t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
  });

  s.test("does not time out when fake clock is moved past the timeout", async t => {
    let result = await runTest(node, createDefinition((_, { clock }) => { clock.tick(5000); }, {
      tags: { timeout: 1000 },
      setups: [(_, { onCleanup }) => {
        let clock = sinon.useFakeTimers();
        onCleanup(() => clock.restore());
        return { clock };
      }],
    }));

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });

  s.test("measures real duration when fake timers are not restored", async t => {
    let clock;

    try {
      let { duration } = await runTest(node, createDefinition(() => {
        clock = sinon.useFakeTimers();
        clock.tick(60000);
      }));

      t.assert(duration >= 0);
      t.assert(duration < 10000);
    } finally {
      clock.restore();
    }
  });

  s.test("returns skipped result when skip tag is set", async t => {
    let result = await runTest(node, createDefinition(() => {}, { tags: { skip: true } }));

    t.same(result, TestNodeResult.skipped(node));
  });

  s.test("skips tests without a body and does not run their setups and teardowns", async t => {
    let calls = [];

    let result = await runTest(node, createDefinition(null, {
      tags: { skip: false },
      setups: [() => { calls.push("setup"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.same(result, TestNodeResult.skipped(node));
    t.same(calls, []);
  });

  s.test("does not run setups, assertions, body, teardowns or cleanups of skipped tests", async t => {
    let calls = [];

    await runTest(node, createDefinition(() => { calls.push("body"); }, {
      tags: { skip: true },
      setups: [(_, { onCleanup }) => {
        calls.push("setup");
        onCleanup(() => { calls.push("cleanup"); });
      }],
      beforeTestAssertions: [() => { calls.push("before"); }],
      afterTestAssertions: [() => { calls.push("after"); }],
      teardowns: [() => { calls.push("teardown"); }],
    }));

    t.same(calls, []);
  });

  s.test("runs tests with skip tag set to false", async t => {
    let result = await runTest(node, createDefinition(() => {}, { tags: { skip: false } }));

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });
});
