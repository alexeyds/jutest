import { jutest } from "jutest-stable";
import { TagFilter } from "#test-run/runtime/tag-filter";

jutest.describe("TagFilter", s => {
  s.describe("#isEmpty", s => {
    s.test("is true only without any tags", t => {
      t.equal(new TagFilter().isEmpty, true);
      t.equal(new TagFilter({ includeTags: {}, excludeTags: {} }).isEmpty, true);
      t.equal(new TagFilter({ includeTags: { api: true } }).isEmpty, false);
      t.equal(new TagFilter({ excludeTags: { api: true } }).isEmpty, false);
    });
  });

  s.describe("#matches", s => {
    s.test("matches everything when filter is empty", t => {
      let filter = new TagFilter();

      t.equal(filter.matches({}), true);
      t.equal(filter.matches({ api: true }), true);
    });

    s.test("matches tests with any of the included tags", t => {
      let filter = new TagFilter({ includeTags: { api: true, type: 'file' } });

      t.equal(filter.matches({ api: true }), true);
      t.equal(filter.matches({ type: 'file', slow: true }), true);
      t.equal(filter.matches({ api: false, type: 'db' }), false);
      t.equal(filter.matches({}), false);
    });

    s.test("does not match tests with any of the excluded tags", t => {
      let filter = new TagFilter({ excludeTags: { api: true, type: 'file' } });

      t.equal(filter.matches({ api: true }), false);
      t.equal(filter.matches({ type: 'file', slow: true }), false);
      t.equal(filter.matches({ api: false, type: 'db' }), true);
      t.equal(filter.matches({}), true);
    });

    s.test("prefers excluded tags over included ones", t => {
      let filter = new TagFilter({ includeTags: { api: true }, excludeTags: { slow: true } });

      t.equal(filter.matches({ api: true }), true);
      t.equal(filter.matches({ api: true, slow: true }), false);
    });

    s.test("matches any of the values given for the same tag", t => {
      let filter = new TagFilter({ includeTags: { type: ['api', 'db'] } });

      t.equal(filter.matches({ type: 'api' }), true);
      t.equal(filter.matches({ type: 'db' }), true);
      t.equal(filter.matches({ type: 'file' }), false);
    });

    s.test("compares values as strings", t => {
      t.equal(new TagFilter({ includeTags: { priority: '1' } }).matches({ priority: 1 }), true);
      t.equal(new TagFilter({ includeTags: { api: 'true' } }).matches({ api: true }), true);
      t.equal(new TagFilter({ includeTags: { priority: 1 } }).matches({ priority: '1' }), true);
    });

    s.test("ignores inherited object properties", t => {
      let filter = new TagFilter({ includeTags: { constructor: Object } });
      t.equal(filter.matches({}), false);
    });
  });
});
