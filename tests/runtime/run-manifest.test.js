import path from "path";
import { jutest } from "jutest";
import { RunManifest } from "#runtime/index";

let testFilesDir = path.join(import.meta.dirname, 'fixtures', 'test-files');
let firstTestFile = path.join(testFilesDir, 'first.test.js');
let nestedTestFile = path.join(testFilesDir, 'nested', 'second.test.js');

jutest.describe("RunManifest", s => {
  s.describe(".init", s => {
    s.test("discovers files in directory recursively", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("accepts file locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [nestedTestFile] });

      t.same(manifest.testFiles, [nestedTestFile]);
    });

    s.test("resolves relative locations from working directory", async t => {
      let relativeLocation = path.relative(process.cwd(), testFilesDir);
      let manifest = await RunManifest.init({ locationsToRun: [relativeLocation] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("deduplicates and sorts files from overlapping locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [nestedTestFile, testFilesDir] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
    });

    s.test("returns no files for empty locations", async t => {
      let manifest = await RunManifest.init({ locationsToRun: [] });

      t.same(manifest.testFiles, []);
    });

    s.test("rejects when location does not exist", async t => {
      let missingLocation = path.join(testFilesDir, 'missing.test.js');

      await t.async.rejects(RunManifest.init({ locationsToRun: [missingLocation] }), /ENOENT/);
    });
  });
});
