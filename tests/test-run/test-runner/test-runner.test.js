import path from "path";
import { jutest } from "jutest-stable";
import { TestTree } from "#test-run/data/test-tree/index";
import { TestRunner } from "#test-run/test-runner/index";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');

let hookNames = ['onRunStart', 'onTestPlanUpdate', 'onTestNodeStart', 'onTestNodeEnd', 'onError', 'onRunEnd'];

class RecordingReporter {
  constructor(context, { hookCalls }) {
    for (let hookName of hookNames) {
      this[hookName] = (...args) => { hookCalls.push({ hookName, args }); };
    }
  }
}

async function runFixture(name, config) {
  let hookCalls = [];
  let runner = await TestRunner.init({
    rootDir: fixturesDir,
    locations: [name],
    order: 'defined',
    reporters: [[RecordingReporter, { hookCalls }]],
    ...config,
  });

  return { runResult: await runner.run(), hookCalls };
}

jutest.describe("TestRunner", { startsWorker: true }, s => {
  s.describe("#run", s => {
    s.test("reports run progress and returns its result", async t => {
      let { runResult, hookCalls } = await runFixture('passing.js');
      let [runStart, planUpdate, fileStart, testStart, testEnd, , runEnd] = hookCalls;
      let [fileNode] = TestTree.findRoots(runResult.testTree);
      let [testNode] = TestTree.findChildren(runResult.testTree, fileNode);

      t.same(hookCalls.map(({ hookName }) => hookName), [
        'onRunStart',
        'onTestPlanUpdate',
        'onTestNodeStart',
        'onTestNodeStart',
        'onTestNodeEnd',
        'onTestNodeEnd',
        'onRunEnd',
      ]);
      t.same(runStart.args, [{ testFiles: [path.join(fixturesDir, 'passing.js')], testLines: {}, includeTags: {}, excludeTags: {}, seed: null }]);
      t.same(planUpdate.args, [runResult.testTree]);
      t.same(fileStart.args, [fileNode, runResult.testTree]);
      t.same(testStart.args, [testNode, runResult.testTree]);
      t.same(testEnd.args, [runResult.testResults[testNode.id], runResult.testTree]);
      t.equal(runEnd.args[0], runResult);

      t.equal(runResult.success, true);
      t.equal(runResult.testCounts.passed, 1);
      t.assert(runResult.duration > 0);
    });

    s.test("only runs tests with matching tags", async t => {
      let { runResult } = await runFixture('tagged.js', { includeTags: { api: true }, excludeTags: { slow: true } });

      t.same(Object.values(runResult.testResults).map(({ node }) => node.fullName), ["api suite fast test"]);
      t.same(runResult.testCounts, { total: 1, passed: 1, failed: 0, skipped: 0, notRun: 0 });
    });

    s.test("only runs tests at given lines", async t => {
      let { runResult } = await runFixture('tagged.js:5');

      t.same(Object.values(runResult.testResults).map(({ node }) => node.fullName), ["api suite slow test"]);
    });

    s.test("reports errors outside of tests", async t => {
      let { runResult, hookCalls } = await runFixture('broken.js');
      let { args: [runtimeError] } = hookCalls.find(({ hookName }) => hookName === 'onError');

      t.equal(runtimeError.error.message, "file is broken");
      t.same(runResult.errors, [runtimeError]);
      t.equal(runResult.success, false);
    });

    s.test("reports interrupted runs", async t => {
      let { runResult, hookCalls } = await runFixture('exiting.js');

      t.same(hookCalls.map(({ hookName }) => hookName), [
        'onRunStart',
        'onTestPlanUpdate',
        'onTestNodeStart',
        'onTestNodeStart',
        'onTestNodeEnd',
        'onTestNodeEnd',
        'onError',
        'onRunEnd',
      ]);
      t.equal(runResult.success, false);
      t.same(runResult.testCounts, { total: 2, passed: 0, failed: 1, skipped: 0, notRun: 1 });
      t.same(runResult.errors.map(({ title }) => title), ['Run stopped while running "exiting test"']);
    });

    s.test("reports invalid locations without running anything", async t => {
      let { runResult, hookCalls } = await runFixture('missing.js');
      let [runStart, error, runEnd] = hookCalls;

      t.same(hookCalls.map(({ hookName }) => hookName), ['onRunStart', 'onError', 'onRunEnd']);
      t.same(runStart.args, [{ testFiles: [], testLines: {}, includeTags: {}, excludeTags: {}, seed: null }]);
      t.same(error.args, [{ title: `Can't read ${path.join(fixturesDir, 'missing.js')} (ENOENT)`, error: null }]);
      t.equal(runEnd.args[0], runResult);

      t.equal(runResult.success, false);
      t.same(runResult.errors, error.args);
      t.equal(runResult.testCounts.total, 0);
    });
  });
});
