import { jutest } from "jutest-stable";
import { TestPathFilter } from "#runner/run-manifest/test-path-filter";

let rootDir = '/project';

function buildFilter({ includeTestFilePatterns=['*.test.js'], excludeTestPaths=[] }={}) {
  return new TestPathFilter({ rootDir, includeTestFilePatterns, excludeTestPaths });
}

jutest.describe("TestPathFilter", s => {
  s.describe("#isTestFile", s => {
    s.test("matches patterns without slash against file name at any depth", t => {
      let filter = buildFilter();

      t.equal(filter.isTestFile('/project/foo.test.js'), true);
      t.equal(filter.isTestFile('/project/deeply/nested/foo.test.js'), true);
      t.equal(filter.isTestFile('/project/foo.js'), false);
    });

    s.test("matches patterns with slash against path relative to root directory", t => {
      let filter = buildFilter({ includeTestFilePatterns: ['tests/**/*.js'] });

      t.equal(filter.isTestFile('/project/tests/unit/foo.js'), true);
      t.equal(filter.isTestFile('/project/src/foo.js'), false);
    });

    s.test("supports brace expansion", t => {
      let filter = buildFilter({ includeTestFilePatterns: ['*.{test,spec}.*'] });

      t.equal(filter.isTestFile('/project/foo.test.js'), true);
      t.equal(filter.isTestFile('/project/foo.spec.mjs'), true);
      t.equal(filter.isTestFile('/project/foo.js'), false);
    });

    s.test("rejects files matching exclude paths", t => {
      let filter = buildFilter({ excludeTestPaths: ['*.slow.test.js', 'tests/legacy/*'] });

      t.equal(filter.isTestFile('/project/foo.slow.test.js'), false);
      t.equal(filter.isTestFile('/project/tests/legacy/foo.test.js'), false);
      t.equal(filter.isTestFile('/project/tests/foo.test.js'), true);
    });

    s.test("ignores directory-only exclude paths", t => {
      let filter = buildFilter({ excludeTestPaths: ['fixtures.test.js/'] });

      t.equal(filter.isTestFile('/project/fixtures.test.js'), true);
    });
  });

  s.describe("#isSearchableDirectory", s => {
    s.test("rejects directories matching exclude paths by name at any depth", t => {
      let filter = buildFilter({ excludeTestPaths: ['node_modules'] });

      t.equal(filter.isSearchableDirectory('/project/node_modules'), false);
      t.equal(filter.isSearchableDirectory('/project/packages/foo/node_modules'), false);
      t.equal(filter.isSearchableDirectory('/project/src'), true);
    });

    s.test("rejects directories matching exclude paths relative to root directory", t => {
      let filter = buildFilter({ excludeTestPaths: ['./tests/fixtures/'] });

      t.equal(filter.isSearchableDirectory('/project/tests/fixtures'), false);
      t.equal(filter.isSearchableDirectory('/project/other/tests/fixtures'), true);
    });

    s.test("ignores include patterns", t => {
      let filter = buildFilter({ includeTestFilePatterns: ['*.test.js'] });

      t.equal(filter.isSearchableDirectory('/project/src'), true);
    });
  });
});
