import path from "path";
import { jutest } from "jutest";
import { RunManifest } from "#runtime/run-manifest/index";

let testFilesDir = path.join(import.meta.dirname, '..', 'fixtures', 'test-files');
let firstTestFile = path.join(testFilesDir, 'first.test.js');
let helperFile = path.join(testFilesDir, 'helper.js');
let ignoredDir = path.join(testFilesDir, 'ignored');
let ignoredTestFile = path.join(ignoredDir, 'ignored.test.js');
let nestedTestFile = path.join(testFilesDir, 'nested', 'second.test.js');

jutest.describe("RunManifest", s => {
  s.describe(".init", s => {
    s.test("discovers test files in directory recursively", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("accepts file locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [nestedTestFile] });

      t.same(manifest.testFiles, [nestedTestFile]);
    });

    s.test("resolves relative locations from working directory", async t => {
      let relativeLocation = path.relative(process.cwd(), testFilesDir);
      let manifest = await RunManifest.init({ locationsToRun: [relativeLocation] });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("deduplicates and sorts files from overlapping locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [nestedTestFile, testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("returns no files for empty locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [] });

      t.same(manifest.testFiles, []);
    });

    s.test("rejects when location does not exist", async t => {
      let missingLocation = path.join(testFilesDir, 'missing.test.js');

      await t.async.rejects(RunManifest.init({ locationsToRun: [missingLocation] }), /ENOENT/);
    });

    s.test("only discovers files matching include patterns", async t => {
      let manifest = await RunManifest.init({
        locationsToRun: [testFilesDir],
        includeTestFilePatterns: ['helper.js'],
      });

      t.same(manifest.testFiles, [helperFile]);
    });

    s.test("skips directories matching exclude paths", async t => {
      let manifest = await RunManifest.init({
        locationsToRun: [testFilesDir],
        excludeTestPaths: ['ignored'],
      });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("includes explicitly given files regardless of patterns", async t => {
      let manifest = await RunManifest.init({
        locationsToRun: [helperFile],
        excludeTestPaths: ['helper.js'],
      });

      t.same(manifest.testFiles, [helperFile]);
    });

    s.test("searches explicitly given directory even if it matches exclude paths", async t => {
      let manifest = await RunManifest.init({
        locationsToRun: [ignoredDir],
        excludeTestPaths: ['ignored'],
      });

      t.same(manifest.testFiles, [ignoredTestFile]);
    });
  });
});
