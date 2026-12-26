import { jutest } from "jutest-stable";
import { parseFrameLocation } from "#utils/parse-frame-location";

let expectedLocation = { file: "/project/user.js", line: 12, column: 5 };

jutest("parseFrameLocation", s => {
  s.test("parses frame with a function name", t => {
    t.same(parseFrameLocation("    at User.save (/project/user.js:12:5)"), expectedLocation);
  });

  s.test("parses frame without a function name", t => {
    t.same(parseFrameLocation("    at /project/user.js:12:5"), expectedLocation);
  });

  s.test("parses async frames", t => {
    t.same(parseFrameLocation("    at async User.save (/project/user.js:12:5)"), expectedLocation);
    t.same(parseFrameLocation("    at async /project/user.js:12:5"), expectedLocation);
  });

  s.test("converts file urls to paths", t => {
    t.same(parseFrameLocation("    at save (file:///project/user.js:12:5)"), expectedLocation);
    t.equal(parseFrameLocation("    at file:///my%20project/user.js:12:5").file, "/my project/user.js");
  });

  s.test("keeps paths of node's internal modules", t => {
    let { file } = parseFrameLocation("    at process.processTimers (node:internal/timers:541:9)");
    t.equal(file, "node:internal/timers");
  });

  s.test("parses paths with parentheses", t => {
    let location = { file: "/project (copy)/user.js", line: 12, column: 5 };

    t.same(parseFrameLocation("    at save (/project (copy)/user.js:12:5)"), location);
    t.same(parseFrameLocation("    at /project (copy)/user.js:12:5"), location);
  });

  s.test("returns null for code inside of eval", t => {
    t.equal(parseFrameLocation("    at eval (eval at save (/project/user.js:12:5), <anonymous>:1:2)"), null);
  });

  s.test("returns null for frames without a location", t => {
    t.equal(parseFrameLocation("    at Array.map (<anonymous>)"), null);
    t.equal(parseFrameLocation(""), null);
  });
});
