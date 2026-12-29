import { jutest } from "jutest-stable";
import { parseLocation } from "#test-run/discovery/discover-files-to-run/parse-location";

jutest.describe("parseLocation", s => {
  s.test("returns paths without line numbers as is", t => {
    t.same(parseLocation('tests/user.test.js'), { path: 'tests/user.test.js', lines: [] });
    t.same(parseLocation('tests'), { path: 'tests', lines: [] });
  });

  s.test("parses one or more line numbers", t => {
    t.same(parseLocation('user.test.js:12'), { path: 'user.test.js', lines: [12] });
    t.same(parseLocation('user.test.js:12,40,7'), { path: 'user.test.js', lines: [12, 40, 7] });
  });

  s.test("ignores column number", t => {
    t.same(parseLocation('user.test.js:12:5'), { path: 'user.test.js', lines: [12] });
  });

  s.test("supports paths with colons", t => {
    t.same(parseLocation('C:/user.test.js:12'), { path: 'C:/user.test.js', lines: [12] });
    t.same(parseLocation('my:14file.js:15'), { path: 'my:14file.js', lines: [15] });
    t.same(parseLocation('C:/user.test.js'), { path: 'C:/user.test.js', lines: [] });
  });
});
