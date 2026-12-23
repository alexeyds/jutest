import path from "path";
import sinon from "sinon";
import { jutest } from "jutest";
import { RuntimeEvents, WorkerRuntime } from "#runtime/index";

function fixturePath(name) {
  return path.join(import.meta.dirname, 'fixtures', name);
}

async function runFixture(name, config, watchdogConfig) {
  let runtime = new WorkerRuntime(config, watchdogConfig);
  let events = [];
  runtime.onEvent(event => events.push(event));

  await runtime.run({ testFiles: [fixturePath(name)] });

  return events;
}

async function captureStdout(callback) {
  let write = sinon.stub(process.stdout, 'write').returns(true);

  try {
    await callback();
    return write.args.map(([chunk]) => String(chunk)).join('');
  } finally {
    write.restore();
  }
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

function findErrors(events) {
  return events.filter(({ type }) => type === RuntimeEvents.Types.error).map(({ payload }) => payload);
}

function findTestResult(events, name) {
  let { payload } = events.find(({ type, payload }) => type === RuntimeEvents.Types.nodeEnd && payload.nodeResult.node.name === name);
  return payload.nodeResult;
}

jutest.describe("WorkerRuntime", s => {
  s.describe("#run", s => {
    s.test("emits runtime events in execution order", async t => {
      let events = await runFixture('passing.js');

      t.same(events.map(describeEvent), [
        `fileLoadStart ${fixturePath('passing.js')}`,
        "testTreeReady",
        `nodeStart ${fixturePath('passing.js')}`,
        "nodeStart suite",
        "nodeStart passing test",
        "nodeEnd passing test",
        "nodeEnd suite",
        `nodeEnd ${fixturePath('passing.js')}`,
      ]);
    });

    s.test("keeps assertion failures of failed tests", async t => {
      let events = await runFixture('failing.js');
      let { status, errors: [error] } = findTestResult(events, "failing test");

      t.equal(status, 'failed');
      t.equal(error.assertionFailure.actual, "1");
      t.equal(error.assertionFailure.expected, "2");
    });

    s.test("applies runtime config", async t => {
      let events = await runFixture('hanging.js', { defaultTimeout: 10 });
      let { errors: [error] } = findTestResult(events, "hanging test");

      t.match(error.message, /timed out after 10ms/);
    });

    s.test("loads test files in isolation from current thread", async t => {
      await runFixture('global-state.js');
      t.equal(globalThis.leakedFromWorkerFixture, undefined);
    });

    s.test("runs the same files again on every call", async t => {
      let firstEvents = await runFixture('passing.js');
      let secondEvents = await runFixture('passing.js');

      t.same(secondEvents.map(describeEvent), firstEvents.map(describeEvent));
    });

    s.test("emits error after completed results when worker crashes", async t => {
      let events = await runFixture('crashing.js');
      let [error] = findErrors(events);

      t.equal(findTestResult(events, "test before crash").status, 'passed');
      t.equal(events.at(-1).type, RuntimeEvents.Types.error);
      t.equal(error.title, 'Run stopped while running "crashing test"');
      t.match(error.error.message, /uncaught error/);
    });

    s.test("emits error when worker exits before finishing the run", async t => {
      let events = await runFixture('exiting.js');
      let [{ title, error }] = findErrors(events);

      t.equal(title, 'Run stopped while running "exiting test"');
      t.equal(error.message, "Runtime exited with code 0");
    });

    s.test("finishes when tests leave active timers behind", async t => {
      let events = await runFixture('leaking.js');

      t.equal(findTestResult(events, "leaking test").status, 'passed');
      t.same(findErrors(events), []);
    });

    s.test("terminates worker when test blocks its thread", async t => {
      let events = await runFixture('blocking.js', { defaultTimeout: 10 }, { gracePeriod: 200 });
      let [{ title, error }] = findErrors(events);

      t.equal(findTestResult(events, "test before blocking").status, 'passed');
      t.equal(title, 'Run stopped while running "blocking test"');
      t.equal(error.message, "Runtime timed out after 10ms");
      t.includes(error.stack, fixturePath('blocking.js'));
    });

    s.test("ends every started node when run is interrupted", async t => {
      let events = await runFixture('interrupted-suite.js');
      let { status, errors: [error] } = findTestResult(events, "exiting test");

      t.same(events.map(describeEvent), [
        `fileLoadStart ${fixturePath('interrupted-suite.js')}`,
        "testTreeReady",
        `nodeStart ${fixturePath('interrupted-suite.js')}`,
        "nodeStart suite",
        "nodeStart exiting test",
        "nodeEnd exiting test",
        "nodeEnd suite",
        `nodeEnd ${fixturePath('interrupted-suite.js')}`,
        "error",
      ]);
      t.equal(status, 'failed');
      t.equal(error.message, "Runtime exited with code 0");
    });

    s.test("terminates worker when test file blocks its thread", async t => {
      let events = await runFixture('blocking-file.js', {}, { gracePeriod: 100, loadingTimeout: 100 });
      let [{ title, error }] = findErrors(events);

      t.equal(title, `Run stopped while loading ${fixturePath('blocking-file.js')}`);
      t.equal(error.message, "Runtime timed out after 100ms");
    });

    s.test("prints all console output before finishing", async t => {
      let output = await captureStdout(() => runFixture('logging.js'));
      let lines = output.trimEnd().split('\n');

      t.equal(lines.length, 1501);
      t.equal(lines.at(-1), "last line");
    });
  });
});
