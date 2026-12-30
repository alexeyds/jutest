import { jutest } from "jutest-stable";
import { PathFilter } from "#test-run/file-discovery/path-filter";

let rootDir = '/project';

function buildFilter({ includeFilePatterns=['*.test.js'], excludePaths=[] }={}) {
  return new PathFilter({ rootDir, includeFilePatterns, excludePaths });
}

jutest.describe("PathFilter", s => {
  s.describe("#isIncludedFile", s => {
    s.test("matches patterns without slash against file name at any depth", t => {
      let filter = buildFilter();

      t.equal(filter.isIncludedFile('/project/foo.test.js'), true);
      t.equal(filter.isIncludedFile('/project/deeply/nested/foo.test.js'), true);
      t.equal(filter.isIncludedFile('/project/foo.js'), false);
    });

    s.test("matches patterns with slash against path relative to root directory", t => {
      let filter = buildFilter({ includeFilePatterns: ['tests/**/*.js'] });

      t.equal(filter.isIncludedFile('/project/tests/unit/foo.js'), true);
      t.equal(filter.isIncludedFile('/project/src/foo.js'), false);
    });

    s.test("supports brace expansion", t => {
      let filter = buildFilter({ includeFilePatterns: ['*.{test,spec}.*'] });

      t.equal(filter.isIncludedFile('/project/foo.test.js'), true);
      t.equal(filter.isIncludedFile('/project/foo.spec.mjs'), true);
      t.equal(filter.isIncludedFile('/project/foo.js'), false);
    });

    s.test("rejects files matching exclude paths", t => {
      let filter = buildFilter({ excludePaths: ['*.slow.test.js', 'tests/legacy/*'] });

      t.equal(filter.isIncludedFile('/project/foo.slow.test.js'), false);
      t.equal(filter.isIncludedFile('/project/tests/legacy/foo.test.js'), false);
      t.equal(filter.isIncludedFile('/project/tests/foo.test.js'), true);
    });

    s.test("ignores directory-only exclude paths", t => {
      let filter = buildFilter({ excludePaths: ['fixtures.test.js/'] });

      t.equal(filter.isIncludedFile('/project/fixtures.test.js'), true);
    });
  });

  s.describe("#isSearchableDirectory", s => {
    s.test("rejects directories matching exclude paths by name at any depth", t => {
      let filter = buildFilter({ excludePaths: ['node_modules'] });

      t.equal(filter.isSearchableDirectory('/project/node_modules'), false);
      t.equal(filter.isSearchableDirectory('/project/packages/foo/node_modules'), false);
      t.equal(filter.isSearchableDirectory('/project/src'), true);
    });

    s.test("rejects directories matching exclude paths relative to root directory", t => {
      let filter = buildFilter({ excludePaths: ['./tests/fixtures/'] });

      t.equal(filter.isSearchableDirectory('/project/tests/fixtures'), false);
      t.equal(filter.isSearchableDirectory('/project/other/tests/fixtures'), true);
    });

    s.test("ignores include patterns", t => {
      let filter = buildFilter({ includeFilePatterns: ['*.test.js'] });

      t.equal(filter.isSearchableDirectory('/project/src'), true);
    });
  });
});
