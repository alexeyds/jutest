import path from "path";
import { jutest } from "jutest-stable";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestTree } from "#test-run/data/test-tree/index";
import { runTests } from "#test-run/runtime/index";

function buildManifest(name) {
  return { testFiles: [{ file: path.join(import.meta.dirname, 'fixtures', name), lines: [] }] };
}

jutest.describe("runTests", { startsWorker: true }, s => {
  s.test("returns result of running all files from the manifest", async t => {
    let runResult = await runTests(buildManifest('passing-and-failing.js'));

    t.equal(runResult.success, false);
    t.same(runResult.testCounts, { total: 2, passed: 1, failed: 1, skipped: 0, notRun: 0 });
    t.assert(runResult.duration > 0);
  });

  s.test("passes events with test tree known at the time", async t => {
    let calls = [];
    let runResult = await runTests(buildManifest('passing-and-failing.js'), {
      onEvent: (event, testTree) => { calls.push({ type: event.type, testTree }); },
    });
    let [fileLoadStart, testTreeReady] = calls;

    t.same(fileLoadStart, { type: RuntimeEvents.Types.fileLoadStart, testTree: TestTree.empty() });
    t.same(testTreeReady, { type: RuntimeEvents.Types.testTreeReady, testTree: runResult.testTree });
    t.equal(calls.at(-1).type, RuntimeEvents.Types.nodeEnd);
  });

  s.test("applies runtime config", async t => {
    let { testResults } = await runTests(buildManifest('hanging.js'), { runtimeConfig: { testTimeout: 10 } });
    let [{ errors: [error] }] = Object.values(testResults);

    t.match(error.message, /timed out after 10ms/);
  });

  s.test("runs tests with source overrides", async t => {
    let runManifest = buildManifest('passing-and-failing.js');
    let [{ file }] = runManifest.testFiles;
    let { testCounts, loadedSourceOverrides } = await runTests(runManifest, { sourceOverrides: { [file]: "" } });

    t.equal(testCounts.total, 0);
    t.same(loadedSourceOverrides, [file]);
  });
});
