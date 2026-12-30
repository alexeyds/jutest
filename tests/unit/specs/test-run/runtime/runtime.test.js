import path from "path";
import { jutest } from "jutest-stable";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { Runtime } from "#test-run/runtime/runtime";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

function fixturePath(name) {
  return path.join(import.meta.dirname, 'fixtures', name);
}

async function runFixtures(names, config, manifestParams) {
  let runtime = new Runtime(config);
  let events = [];
  runtime.onEvent(event => events.push(event));

  await runtime.run({ testFiles: names.map(name => ({ file: fixturePath(name), lines: [] })), ...manifestParams });

  return events;
}

function describeEvent({ type, payload }) {
  if (type === RuntimeEvents.Types.fileLoadStart) {
    return `${type} ${payload.file}`;
  } else if (type === RuntimeEvents.Types.nodeStart) {
    return `${type} ${payload.node.name}`;
  } else if (type === RuntimeEvents.Types.nodeEnd) {
    return `${type} ${payload.nodeResult.node.name}`;
  } else {
    return type;
  }
}

jutest.describe("Runtime", s => {
  s.describe("#run", s => {
    s.test("emits loaded test tree", async t => {
      let [, event] = await runFixtures(['tree-ready.js']);
      let [fileNode] = TestTree.findRoots(event.payload.testTree);
      let [testNode] = TestTree.findChildren(event.payload.testTree, fileNode);

      t.equal(event.type, RuntimeEvents.Types.testTreeReady);
      t.equal(fileNode.name, fixturePath('tree-ready.js'));
      t.equal(testNode.name, "loaded test");
    });

    s.test("emits file load durations with loaded test tree", async t => {
      let events = await runFixtures(['broken.js']);
      let { payload } = events.find(({ type }) => type === RuntimeEvents.Types.testTreeReady);

      t.same(Object.keys(payload.fileLoadDurations), [fixturePath('broken.js')]);
    });

    s.test("emits start and end events for every node in execution order", async t => {
      let events = await runFixtures(['nested.js']);

      t.same(events.map(describeEvent), [
        `fileLoadStart ${fixturePath('nested.js')}`,
        "testTreeReady",
        `nodeStart ${fixturePath('nested.js')}`,
        "nodeStart suite",
        "nodeStart first test",
        "nodeEnd first test",
        "nodeStart second test",
        "nodeEnd second test",
        "nodeEnd suite",
        `nodeEnd ${fixturePath('nested.js')}`,
      ]);
    });

    s.test("only loads matching tests into the test tree and runs them", async t => {
      let events = await runFixtures(['tagged.js'], {}, { includeTags: { api: true }, excludeTags: { slow: true } });
      let { payload } = events.find(({ type }) => type === RuntimeEvents.Types.testTreeReady);

      t.same(Object.values(payload.testTree.nodes).map(({ name }) => name), [fixturePath('tagged.js'), "api suite", "fast test"]);
      t.same(events.map(describeEvent), [
        `fileLoadStart ${fixturePath('tagged.js')}`,
        "testTreeReady",
        `nodeStart ${fixturePath('tagged.js')}`,
        "nodeStart api suite",
        "nodeStart fast test",
        "nodeEnd fast test",
        "nodeEnd api suite",
        `nodeEnd ${fixturePath('tagged.js')}`,
      ]);
    });

    s.test("prefers line numbers over tags in files that have them", async t => {
      let events = await runFixtures([], {}, {
        testFiles: [
          { file: fixturePath('line-numbers.js'), lines: [6] },
          { file: fixturePath('other-line-numbers.js'), lines: [] },
        ],
        excludeTags: { slow: true },
      });
      let { payload } = events.find(({ type }) => type === RuntimeEvents.Types.testTreeReady);

      t.same(Object.values(payload.testTree.nodes).filter(TestNode.isTest).map(({ name }) => name), ["slow test", "other fast test"]);
    });

    s.test("runs tests in the order defined by seed", async t => {
      let events = await runFixtures(['shuffled.js'], {}, { seed: 1 });
      let { payload } = events.find(({ type }) => type === RuntimeEvents.Types.testTreeReady);
      let [fileNode] = TestTree.findRoots(payload.testTree);
      let names = TestTree.findChildren(payload.testTree, fileNode).map(({ name }) => name);
      let startedNames = events.filter(({ type }) => type === RuntimeEvents.Types.nodeStart).map(({ payload }) => payload.node.name);

      t.same(names, shuffleBySeed(["alpha", "bravo", "delta", "gamma", "omega"], { seed: 1, getKey: name => name }));
      t.same(startedNames.slice(1), names);
    });

    s.test("emits test results with serialized errors", async t => {
      let events = await runFixtures(['failing.js']);
      let { nodeResult } = events.find(({ type, payload }) => type === RuntimeEvents.Types.nodeEnd && payload.nodeResult.node.name === "failing test").payload;
      let [error] = nodeResult.errors;

      t.equal(nodeResult.status, 'failed');
      t.equal(nodeResult.errors.length, 1);
      t.equal(error.message, "test failed");
      t.equal(error.header, "Error: test failed");
    });

    s.test("fails tests that exceed test timeout", async t => {
      let events = await runFixtures(['hanging.js'], { testTimeout: 10 });
      let { nodeResult } = events.find(({ type }) => type === RuntimeEvents.Types.nodeEnd).payload;

      t.equal(nodeResult.node.name, "hanging test");
      t.equal(nodeResult.status, 'failed');
      t.match(nodeResult.errors[0].message, /timed out after 10ms/);
    });

    s.test("emits error for files that failed to load and runs the rest", async t => {
      let events = await runFixtures(['broken.js', 'after-broken.js']);
      let [, errorEvent] = events;

      t.equal(errorEvent.type, RuntimeEvents.Types.error);
      t.equal(errorEvent.payload.title, `File ${fixturePath('broken.js')} failed to load`);
      t.equal(errorEvent.payload.error.message, "file is broken");
      t.same(events.slice(2).map(describeEvent), [
        `fileLoadStart ${fixturePath('after-broken.js')}`,
        "testTreeReady",
        `nodeStart ${fixturePath('after-broken.js')}`,
        "nodeStart test after broken file",
        "nodeEnd test after broken file",
        `nodeEnd ${fixturePath('after-broken.js')}`,
      ]);
    });
  });
});
