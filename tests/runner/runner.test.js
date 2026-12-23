import path from "path";
import { jutest } from "jutest";
import { Runner } from "#runner/index";
import { TestTree } from "#runtime/test-tree/index";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');

let hookNames = ['onRunStart', 'onTestPlanUpdate', 'onTestNodeStart', 'onTestNodeEnd', 'onError', 'onRunEnd'];

class RecordingReporter {
  constructor(context, { hookCalls }) {
    for (let hookName of hookNames) {
      this[hookName] = (...args) => { hookCalls.push({ hookName, args }); };
    }
  }
}

async function runFixture(name) {
  let hookCalls = [];
  let runner = await Runner.init({
    rootDir: fixturesDir,
    locationsToRun: [name],
    reporters: [[RecordingReporter, { hookCalls }]],
  });

  return { runResult: await runner.run(), hookCalls };
}

jutest.describe("Runner", s => {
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
      t.same(runStart.args, [{ testFiles: [path.join(fixturesDir, 'passing.js')] }]);
      t.same(planUpdate.args, [runResult.testTree]);
      t.same(fileStart.args, [fileNode, runResult.testTree]);
      t.same(testStart.args, [testNode, runResult.testTree]);
      t.same(testEnd.args, [runResult.testResults[testNode.id], runResult.testTree]);
      t.equal(runEnd.args[0], runResult);

      t.equal(runResult.success, true);
      t.equal(runResult.testCounts.passed, 1);
      t.assert(runResult.duration > 0);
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
      t.same(runResult.testCounts, { total: 1, passed: 0, failed: 1, skipped: 0 });
      t.same(runResult.errors.map(({ title }) => title), ['Runtime exited with code 0 while running "exiting test", 1 test did not run']);
    });
  });
});
