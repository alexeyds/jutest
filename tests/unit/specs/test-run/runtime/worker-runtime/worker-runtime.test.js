import path from "path";
import sinon from "sinon";
import { jutest } from "jutest-stable";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { WorkerRuntime } from "#test-run/runtime/worker-runtime/index";

function fixturePath(name) {
  return path.join(import.meta.dirname, 'fixtures', name);
}

async function runFixture(name, config) {
  let { events } = await runWithOverrides(name, { config });
  return events;
}

async function runWithOverrides(name, { config, sourceOverrides }={}) {
  let runtime = new WorkerRuntime(config);
  let events = [];
  runtime.onEvent(event => events.push(event));

  let { loadedSourceOverrides } = await runtime.run({ testFiles: [{ file: fixturePath(name), lines: [] }] }, { sourceOverrides });

  return { events, loadedSourceOverrides };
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

jutest.describe("WorkerRuntime", { startsWorker: true }, s => {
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
      let events = await runFixture('hanging.js', { testTimeout: 10 });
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

    s.test("loads setup file before test files", async t => {
      let events = await runFixture('after-setup.js', { setupFile: fixturePath('setup-file.js') });

      t.same(events.slice(0, 2).map(describeEvent), [
        `fileLoadStart ${fixturePath('setup-file.js')}`,
        `fileLoadStart ${fixturePath('after-setup.js')}`,
      ]);
      t.equal(findTestResult(events, "setup is finished").status, 'passed');
      t.equal(findTestResult(events, "precompiled value").status, 'passed');
    });

    s.test("does not load test files when setup file is broken", async t => {
      let events = await runFixture('passing.js', { setupFile: fixturePath('broken-setup-file.js') });
      let [{ title, error }] = findErrors(events);

      t.same(events.map(describeEvent), [`fileLoadStart ${fixturePath('broken-setup-file.js')}`, "error"]);
      t.equal(title, `Setup file ${fixturePath('broken-setup-file.js')} failed to load`);
      t.equal(error.message, "setup is broken");
    });

    s.test("passes overridden sources through hooks registered by setup file", async t => {
      let sourceOverrides = { [fixturePath('precompiled.js')]: 'export let value = "overridden SOURCE";' };
      let { events } = await runWithOverrides('after-setup.js', { sourceOverrides, config: { setupFile: fixturePath('setup-file.js') } });
      let { errors: [error] } = findTestResult(events, "precompiled value");

      t.includes(error.assertionFailure.actual, "overridden compiled");
    });

    s.test("replaces sources of overridden modules", async t => {
      let sourceOverrides = {
        [fixturePath('double.js')]: "export function double() { return 'overridden double'; }",
        [fixturePath('triple.cjs')]: "exports.triple = () => 'overridden triple';",
      };
      let { events } = await runWithOverrides('importing.js', { sourceOverrides });
      let { errors: [doubleError] } = findTestResult(events, "double");
      let { errors: [tripleError] } = findTestResult(events, "triple");

      t.includes(doubleError.assertionFailure.actual, "overridden double");
      t.includes(tripleError.assertionFailure.actual, "overridden triple");
    });

    s.test("only overrides sources for a single run", async t => {
      let sourceOverrides = { [fixturePath('double.js')]: "export function double() { return 0; }" };
      let { events: overriddenEvents } = await runWithOverrides('importing.js', { sourceOverrides });
      let originalEvents = await runFixture('importing.js');

      t.equal(findTestResult(overriddenEvents, "double").status, 'failed');
      t.equal(findTestResult(originalEvents, "double").status, 'passed');
    });

    s.test("returns overridden files that were loaded", async t => {
      let sourceOverrides = {
        [fixturePath('double.js')]: "export function double() { return 0; }",
        [fixturePath('never-imported.js')]: "",
      };
      let { loadedSourceOverrides } = await runWithOverrides('importing.js', { sourceOverrides });

      t.same(loadedSourceOverrides, [fixturePath('double.js')]);
    });

    s.test("returns loaded overrides when run is interrupted", async t => {
      let sourceOverrides = { [fixturePath('double.js')]: "process.exit(); export function double() {}" };
      let { events, loadedSourceOverrides } = await runWithOverrides('importing.js', { sourceOverrides });

      t.match(findErrors(events)[0].title, /^Run stopped/);
      t.same(loadedSourceOverrides, [fixturePath('double.js')]);
    });

    s.test("returns no loaded overrides for regular runs", async t => {
      let { loadedSourceOverrides } = await runWithOverrides('importing.js');
      t.same(loadedSourceOverrides, []);
    });

    s.test("overrides modules used by the runtime itself", async t => {
      let runtimeFile = path.resolve(import.meta.dirname, '../../../../../../lib/test-run/runtime/runtime.js');
      let sourceOverrides = { [runtimeFile]: "export class Runtime { constructor() { throw new Error('overridden runtime'); } }" };
      let { events, loadedSourceOverrides } = await runWithOverrides('passing.js', { sourceOverrides });
      let [{ error }] = findErrors(events);

      t.same(loadedSourceOverrides, [runtimeFile]);
      t.match(error.message, /overridden runtime/);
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
      let events = await runFixture('blocking.js', { testTimeout: 10 });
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
      let events = await runFixture('blocking-file.js', { fileLoadTimeout: 100 });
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
