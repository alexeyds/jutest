import path from "path";
import { jutest } from "jutest";
import { Runtime, RuntimeEvents } from "#runtime/index";
import { TestTree } from "#runtime/test-tree/index";

function fixturePath(name) {
  return path.join(import.meta.dirname, 'fixtures', name);
}

async function runFixtures(names) {
  let runtime = new Runtime();
  let events = [];
  runtime.onEvent(event => events.push(event));

  await runtime.run({ testFiles: names.map(fixturePath) });

  return events;
}

function describeEvent({ type, payload }) {
  if (type === RuntimeEvents.Types.testStart) {
    return `${type} ${payload.node.name}`;
  } else if (type === RuntimeEvents.Types.testEnd) {
    return `${type} ${payload.testResult.node.name}`;
  } else {
    return type;
  }
}

jutest.describe("Runtime", s => {
  s.describe("#run", s => {
    s.test("emits loaded test tree", async t => {
      let [event] = await runFixtures(['tree-ready.js']);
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
        "testTreeReady",
        `testStart ${fixturePath('nested.js')}`,
        "testStart suite",
        "testStart first test",
        "testEnd first test",
        "testStart second test",
        "testEnd second test",
        "testEnd suite",
        `testEnd ${fixturePath('nested.js')}`,
      ]);
    });

    s.test("emits test results with serialized errors", async t => {
      let events = await runFixtures(['failing.js']);
      let { testResult } = events.find(({ type, payload }) => type === RuntimeEvents.Types.testEnd && payload.testResult.node.name === "failing test").payload;
      let [error] = testResult.errors;

      t.equal(testResult.status, 'failed');
      t.equal(testResult.errors.length, 1);
      t.equal(error.message, "test failed");
      t.equal(error.header, "Error: test failed");
    });

    s.test("emits error for files that failed to load and runs the rest", async t => {
      let events = await runFixtures(['broken.js', 'after-broken.js']);
      let [errorEvent] = events;

      t.equal(errorEvent.type, RuntimeEvents.Types.error);
      t.equal(errorEvent.payload.title, `File ${fixturePath('broken.js')} failed to load`);
      t.equal(errorEvent.payload.error.message, "file is broken");
      t.same(events.slice(1).map(describeEvent), [
        "testTreeReady",
        `testStart ${fixturePath('after-broken.js')}`,
        "testStart test after broken file",
        "testEnd test after broken file",
        `testEnd ${fixturePath('after-broken.js')}`,
      ]);
    });
  });
});
