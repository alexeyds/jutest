import path from "path";
import { jutest } from "jutest-stable";
import { RunManifest } from "#test-run/discovery/run-manifest";

let testFilesDir = path.join(import.meta.dirname, 'fixtures', 'run-manifest');
let firstTestFile = path.join(testFilesDir, 'first.test.js');
let helperFile = path.join(testFilesDir, 'helper.js');
let ignoredTestFile = path.join(testFilesDir, 'ignored', 'ignored.test.js');
let nestedTestFile = path.join(testFilesDir, 'nested', 'second.test.js');

function initResult(options) {
  return RunManifest.init({
    rootDir: testFilesDir,
    locations: ['first.test.js'],
    includeTestFilePatterns: ['*.test.js'],
    excludeTestPaths: [],
    ...options,
  });
}

async function initManifest(options) {
  let { value } = await initResult(options);
  return value;
}

jutest.describe("RunManifest", s => {
  s.describe(".init", s => {
    s.test("discovers test files in given locations", async t => {
      let manifest = await initManifest({ locations: ['nested', 'first.test.js'] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
      t.same(manifest.testLines, {});
    });

    s.test("returns line numbers of files that have them", async t => {
      let manifest = await initManifest({ locations: ['first.test.js:4,12', 'nested'] });

      t.same(manifest.testFiles, [firstTestFile, nestedTestFile]);
      t.same(manifest.testLines, { [firstTestFile]: [4, 12] });
    });

    s.test("filters files by include and exclude patterns", async t => {
      let manifest = await initManifest({
        locations: [testFilesDir],
        includeTestFilePatterns: ['*.test.js', 'helper.js'],
        excludeTestPaths: ['ignored'],
      });

      t.same(manifest.testFiles, [firstTestFile, helperFile, nestedTestFile]);
    });

    s.test("fails when files can't be discovered", async t => {
      let { errors } = await initResult({ locations: ['missing.test.js'] });
      t.same(errors, [`Can't read ${path.join(testFilesDir, 'missing.test.js')} (ENOENT)`]);
    });

    s.test("fails when there are no test files in given locations", async t => {
      let { errors } = await initResult({ locations: ['nested', 'ignored'], includeTestFilePatterns: ['*.spec.js'] });
      t.same(errors, ["No test files were found in nested, ignored"]);
    });

    s.test("fails when no locations are given", async t => {
      let { errors } = await initResult({ locations: [] });
      t.same(errors, ["No test locations were given"]);
    });

    s.test("keeps given tags", async t => {
      let manifest = await initManifest({ includeTags: { api: true }, excludeTags: { slow: true } });

      t.same(manifest.includeTags, { api: true });
      t.same(manifest.excludeTags, { slow: true });
    });

    s.test("shuffles files by seed", async t => {
      let orders = [];

      for (let seed = 0; seed < 50; seed++) {
        let manifest = await initManifest({ locations: [testFilesDir], seed });

        t.equal(manifest.seed, seed);
        t.same(manifest.testFiles.toSorted(), [firstTestFile, ignoredTestFile, nestedTestFile]);
        orders.push(manifest.testFiles.join());
      }

      t.equal(new Set(orders).size, 6);
    });

    s.test("doesn't shuffle files by default", async t => {
      let manifest = await initManifest({ locations: [testFilesDir] });

      t.equal(manifest.seed, null);
      t.same(manifest.testFiles, [firstTestFile, ignoredTestFile, nestedTestFile]);
    });

    s.test("defaults to empty tags", async t => {
      let manifest = await initManifest();

      t.same(manifest.includeTags, {});
      t.same(manifest.excludeTags, {});
    });
  });
});
