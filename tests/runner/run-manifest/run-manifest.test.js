import path from "path";
import { jutest } from "jutest-stable";
import { RunManifest } from "#runner/run-manifest/index";

let testFilesDir = path.join(import.meta.dirname, 'fixtures');
let firstTestFile = path.join(testFilesDir, 'first.test.js');
let helperFile = path.join(testFilesDir, 'helper.js');
let ignoredDir = path.join(testFilesDir, 'ignored');
let ignoredTestFile = path.join(ignoredDir, 'ignored.test.js');
let nestedTestFile = path.join(testFilesDir, 'nested', 'second.test.js');

function initManifest(options) {
  return RunManifest.init({
    rootDir: testFilesDir,
    includeTestFilePatterns: ['*.test.js'],
    excludeTestPaths: [],
    ...options,
  });
}

jutest.describe("RunManifest", s => {
  s.describe(".init", s => {
    s.test("discovers test files in directory recursively", async t => {
      let manifest = await initManifest({ locationsToRun: [testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("accepts file locations", async t => {
      let manifest = await initManifest({ locationsToRun: [nestedTestFile] });

      t.same(manifest.testFiles, [nestedTestFile]);
    });

    s.test("resolves relative locations from root directory", async t => {
      let manifest = await initManifest({ locationsToRun: ['nested', 'first.test.js'] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("deduplicates and sorts files from overlapping locations", async t => {
      let manifest = await initManifest({ locationsToRun: [nestedTestFile, testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("returns no files for empty locations", async t => {
      let manifest = await initManifest({ locationsToRun: [] });

      t.same(manifest.testFiles, []);
    });

    s.test("parses line numbers of file locations", async t => {
      let manifest = await initManifest({ locationsToRun: ['first.test.js:4,12', 'nested'] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
      t.same(manifest.testLines, { [firstTestFile]: [4, 12] });
    });

    s.test("combines line numbers of the same file", async t => {
      let manifest = await initManifest({ locationsToRun: ['first.test.js:4', `${firstTestFile}:12`] });

      t.same(manifest.testFiles, [firstTestFile]);
      t.same(manifest.testLines, { [firstTestFile]: [4, 12] });
    });

    s.test("ignores line numbers when the whole file is also included", async t => {
      for (let locationsToRun of [['first.test.js:4', testFilesDir], ['first.test.js', 'first.test.js:4']]) {
        let manifest = await initManifest({ locationsToRun });
        t.same(manifest.testLines, {});
      }
    });

    s.test("rejects line numbers of directories", async t => {
      await t.async.rejects(initManifest({ locationsToRun: ['nested:4'] }), /can only be used with files/);
    });

    s.test("keeps given tags", async t => {
      let manifest = await initManifest({ locationsToRun: [], includeTags: { api: true }, excludeTags: { slow: true } });

      t.same(manifest.includeTags, { api: true });
      t.same(manifest.excludeTags, { slow: true });
    });

    s.test("shuffles files by seed", async t => {
      let orders = [];

      for (let seed = 0; seed < 50; seed++) {
        let manifest = await initManifest({ locationsToRun: [testFilesDir], seed });

        t.equal(manifest.seed, seed);
        t.same(manifest.testFiles.toSorted(), [firstTestFile, ignoredTestFile, nestedTestFile]);
        orders.push(manifest.testFiles.join());
      }

      t.equal(new Set(orders).size, 6);
    });

    s.test("doesn't shuffle files by default", async t => {
      let manifest = await initManifest({ locationsToRun: [testFilesDir] });

      t.equal(manifest.seed, null);
      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("defaults to empty tags", async t => {
      let manifest = await initManifest({ locationsToRun: [] });

      t.same(manifest.includeTags, {});
      t.same(manifest.excludeTags, {});
    });

    s.test("rejects when location does not exist", async t => {
      await t.async.rejects(initManifest({ locationsToRun: ['missing.test.js'] }), /ENOENT/);
    });

    s.test("only discovers files matching include patterns", async t => {
      let manifest = await initManifest({
        locationsToRun: [testFilesDir],
        includeTestFilePatterns: ['helper.js'],
      });

      t.same(manifest.testFiles, [helperFile]);
    });

    s.test("skips directories matching exclude paths", async t => {
      let manifest = await initManifest({
        locationsToRun: [testFilesDir],
        excludeTestPaths: ['ignored'],
      });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("matches exclude paths with slash relative to root directory", async t => {
      let manifest = await initManifest({
        locationsToRun: [testFilesDir],
        excludeTestPaths: ['nested/second.test.js'],
      });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile]);
    });

    s.test("includes explicitly given files regardless of patterns", async t => {
      let manifest = await initManifest({
        locationsToRun: [helperFile],
        excludeTestPaths: ['helper.js'],
      });

      t.same(manifest.testFiles, [helperFile]);
    });

    s.test("searches explicitly given directory even if it matches exclude paths", async t => {
      let manifest = await initManifest({
        locationsToRun: [ignoredDir],
        excludeTestPaths: ['ignored'],
      });

      t.same(manifest.testFiles, [ignoredTestFile]);
    });
  });
});
