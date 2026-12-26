import { jutest } from "jutest-stable";
import { parseFrameLocation } from "#utils/parse-frame-location";

jutest.describe("parseFrameLocation", s => {
  s.test("parses frames with and without function name", t => {
    let location = { file: '/project/user.js', line: 12, column: 5 };

    t.same(parseFrameLocation("    at save (file:///project/user.js:12:5)"), location);
    t.same(parseFrameLocation("    at file:///project/user.js:12:5"), location);
    t.same(parseFrameLocation("    at save (/project/user.js:12:5)"), location);
  });

  s.test("parses async frames", t => {
    let location = { file: '/project/user.js', line: 12, column: 5 };

    t.same(parseFrameLocation("    at async save (file:///project/user.js:12:5)"), location);
    t.same(parseFrameLocation("    at async file:///project/user.js:12:5"), location);
  });

  s.test("keeps names of node modules", t => {
    t.same(parseFrameLocation("    at new URL (node:internal/url:910:25)"), { file: 'node:internal/url', line: 910, column: 25 });
  });

  s.test("returns null for frames without location", t => {
    t.equal(parseFrameLocation("    at JSON.parse (<anonymous>)"), null);
  });
});
