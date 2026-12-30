import sinon from "sinon";
import { jutest } from "jutest-stable";
import { runTestNode } from "#test-run/runtime/run-test-node/index";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestPlan } from "#test-run/runtime/test-plan/index";
import { Spec } from "#jutest/spec/index";
import { CallSite } from "#utils/call-site";

let file = "/project/user.test.js";

function testSpec(params) {
  return Spec.test({ name: "my test", body: () => {}, callSite: new CallSite(), ...params });
}

function suiteSpec(params) {
  return Spec.suite({ name: "my suite", body: () => {}, callSite: new CallSite(), ...params });
}

function failingBody() {
  throw new Error("oops");
}

function recordEvents() {
  let events = [];
  let onEvent = event => events.push(event);

  return { events, onEvent };
}

function describeEvents(events) {
  return events.map(({ type, payload }) => {
    let node = type === RuntimeEvents.Types.nodeStart ? payload.node : payload.nodeResult.node;
    return `${type} ${node.name}`;
  });
}

jutest.describe("runTestNode", s => {
  s.test("runs test node and returns its result", async t => {
    let plan = new TestPlan();
    let testNode = plan.addSpec(testSpec({ body: failingBody }), plan.addFile(file));

    let result = await runTestNode(plan, testNode);

    t.equal(result.node, testNode);
    t.equal(result.status, TestNodeResult.Statuses.failed);
    t.same(result.errors.map(error => error.message), ["oops"]);
  });

  s.test("emits start and end events for every node in execution order", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    let suiteNode = plan.addSpec(suiteSpec({ name: "suite" }), fileNode);
    plan.addSpec(testSpec({ name: "first" }), suiteNode);
    plan.addSpec(testSpec({ name: "second" }), suiteNode);
    let { events, onEvent } = recordEvents();

    await runTestNode(plan, fileNode, { onEvent });

    t.same(describeEvents(events), [
      `nodeStart ${file}`,
      "nodeStart suite",
      "nodeStart first",
      "nodeEnd first",
      "nodeStart second",
      "nodeEnd second",
      "nodeEnd suite",
      `nodeEnd ${file}`,
    ]);
  });

  s.test("emits the returned result in end event", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec(), fileNode);
    let { events, onEvent } = recordEvents();

    let result = await runTestNode(plan, fileNode, { onEvent });

    t.same(events.at(-1), RuntimeEvents.nodeEnd(result));
  });

  s.test("passes group nodes when all children pass", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec(), fileNode);
    plan.addSpec(testSpec(), fileNode);

    let result = await runTestNode(plan, fileNode);

    t.equal(result.status, TestNodeResult.Statuses.passed);
    t.equal(typeof result.duration, 'number');
  });

  s.test("fails all ancestors without errors when a child fails", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    let suiteNode = plan.addSpec(suiteSpec(), fileNode);
    plan.addSpec(testSpec(), suiteNode);
    plan.addSpec(testSpec({ body: failingBody }), suiteNode);
    let { events, onEvent } = recordEvents();

    let fileResult = await runTestNode(plan, fileNode, { onEvent });
    let suiteResult = events.find(({ type, payload }) => type === RuntimeEvents.Types.nodeEnd && payload.nodeResult.node === suiteNode).payload.nodeResult;

    t.equal(fileResult.status, TestNodeResult.Statuses.failed);
    t.same(fileResult.errors, []);
    t.equal(suiteResult.status, TestNodeResult.Statuses.failed);
    t.same(suiteResult.errors, []);
  });

  s.test("skips group nodes when all children are skipped", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    let suiteNode = plan.addSpec(suiteSpec({ tags: { skip: true } }), fileNode);
    plan.addSpec(testSpec(), suiteNode);
    plan.addSpec(testSpec(), suiteNode);

    let result = await runTestNode(plan, fileNode);

    t.equal(result.status, TestNodeResult.Statuses.skipped);
  });

  s.test("never runs tests of skipped suites even if they disable skip tag", async t => {
    let plan = new TestPlan();
    let calls = [];
    let body = () => { calls.push("body"); };
    let suiteNode = plan.addSpec(suiteSpec({ tags: { skip: true } }), plan.addFile(file));
    let nestedSuiteNode = plan.addSpec(suiteSpec({ tags: { skip: false } }), suiteNode);
    let testNode = plan.addSpec(testSpec({ body, tags: { skip: false } }), suiteNode);
    let nestedTestNode = plan.addSpec(testSpec({ body, tags: { skip: false } }), nestedSuiteNode);
    let { events, onEvent } = recordEvents();

    await runTestNode(plan, suiteNode, { onEvent });

    let results = events.filter(({ type }) => type === RuntimeEvents.Types.nodeEnd).map(({ payload }) => payload.nodeResult);

    t.same(calls, []);
    t.same(results, [
      TestNodeResult.skipped(nestedTestNode),
      TestNodeResult.skipped(nestedSuiteNode),
      TestNodeResult.skipped(testNode),
      TestNodeResult.skipped(suiteNode),
    ]);
  });

  s.test("passes group nodes when only some children are skipped", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec({ tags: { skip: true } }), fileNode);
    plan.addSpec(testSpec(), fileNode);

    let result = await runTestNode(plan, fileNode);

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });

  s.test("skips group nodes without children", async t => {
    let plan = new TestPlan();

    let result = await runTestNode(plan, plan.addFile(file));

    t.equal(result.status, TestNodeResult.Statuses.skipped);
  });

  s.test("skips group nodes when all children are either skipped or empty", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec({ tags: { skip: true } }), fileNode);
    plan.addSpec(suiteSpec({ body: null }), fileNode);

    let result = await runTestNode(plan, fileNode);

    t.equal(result.status, TestNodeResult.Statuses.skipped);
  });

  s.test("passes group nodes when some children are empty and others pass", async t => {
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec(), fileNode);
    plan.addSpec(suiteSpec({ body: null }), fileNode);

    let result = await runTestNode(plan, fileNode);

    t.equal(result.status, TestNodeResult.Statuses.passed);
  });

  s.test("measures real duration of group nodes when fake timers are not restored", async t => {
    let clock;
    let plan = new TestPlan();
    let fileNode = plan.addFile(file);
    plan.addSpec(testSpec({ body: () => { clock = sinon.useFakeTimers(); clock.tick(60000); } }), fileNode);

    try {
      let { duration } = await runTestNode(plan, fileNode);

      t.assert(duration >= 0);
      t.assert(duration < 10000);
    } finally {
      clock.restore();
    }
  });

  s.test("passes test timeout to tests", async t => {
    let plan = new TestPlan();
    let testNode = plan.addSpec(testSpec({ body: () => new Promise(resolve => setTimeout(resolve, 50)) }), plan.addFile(file));

    let result = await runTestNode(plan, testNode, { testTimeout: 10 });

    t.same(result.errors.map(error => error.message), ["Test timed out after 10ms"]);
  });
});
