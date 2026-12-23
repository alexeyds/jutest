import path from "path";
import { jutest } from "jutest";
import { loadTestPlan } from "#runtime/test-plan/index";
import { TestTree } from "#runtime/test-tree/index";
import { serializeError } from "#utils/serialize-error";

function fixturePath(name) {
  return path.join(import.meta.dirname, 'fixtures', name);
}

async function loadFixtures(names) {
  let startedFiles = [];
  let loadErrors = [];
  let { testPlan, fileLoadDurations } = await loadTestPlan({
    runManifest: { testFiles: names.map(fixturePath) },
    onLoadStart: file => { startedFiles.push(file); },
    onLoadError: (file, error) => { loadErrors.push({ file, error }); },
  });

  return { testTree: testPlan.testTree, fileLoadDurations, startedFiles, loadErrors };
}

jutest.describe("loadTestPlan", s => {
  s.test("loads all files from run manifest into one plan", async t => {
    let { testTree, fileLoadDurations, loadErrors } = await loadFixtures(['first.js', 'second.js']);
    let [firstFile, secondFile] = TestTree.findRoots(testTree);
    let [firstTest] = TestTree.findChildren(testTree, firstFile);
    let [secondTest] = TestTree.findChildren(testTree, secondFile);

    t.equal(firstFile.name, fixturePath('first.js'));
    t.equal(firstTest.name, "first test");
    t.equal(secondFile.name, fixturePath('second.js'));
    t.equal(secondTest.name, "second test");
    t.same(loadErrors, []);
    t.assert(fileLoadDurations[fixturePath('first.js')] > 0);
    t.assert(fileLoadDurations[fixturePath('second.js')] > 0);
  });

  s.test("reports every file before loading it", async t => {
    let names = ['broken-suite.js', 'after-broken-suite.js'];
    let { startedFiles } = await loadFixtures(names);

    t.same(startedFiles, names.map(fixturePath));
  });

  s.test("reports files that failed to load and skips them", async t => {
    let { testTree, fileLoadDurations, loadErrors } = await loadFixtures(['broken-suite.js', 'after-broken-suite.js']);
    let [{ file, error }] = loadErrors;

    t.equal(loadErrors.length, 1);
    t.equal(file, fixturePath('broken-suite.js'));
    t.equal(error.message, "suite is broken");
    t.excludes(serializeError(error).stack, "lib/runtime/");
    t.same(TestTree.findRoots(testTree).map(node => node.name), [fixturePath('after-broken-suite.js')]);
    t.assert(fileLoadDurations[fixturePath('broken-suite.js')] > 0);
  });
});
