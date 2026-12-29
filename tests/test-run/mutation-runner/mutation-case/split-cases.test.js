import { jutest } from "jutest-stable";
import { splitCases } from "#test-run/mutation-runner/mutation-case/split-cases";

jutest.describe("splitCases", s => {
  s.test("splits text by case titles", t => {
    t.same(splitCases("\n# first\na.js\n\n# second\r\nb.js"), [
      { title: "first", lineNumber: 2, lines: ["a.js", ""] },
      { title: "second", lineNumber: 5, lines: ["b.js"] },
    ]);
  });

  s.test("ignores titles inside search blocks", t => {
    let block = ["<<<<<<< SEARCH", "# one", "=======", "# two", ">>>>>>> REPLACE"];
    let cases = splitCases(["# first", ...block, "# second"].join('\n'));

    t.same(cases, [
      { title: "first", lineNumber: 1, lines: block },
      { title: "second", lineNumber: 7, lines: [] },
    ]);
  });

  s.test("returns text before the first title as untitled case", t => {
    t.same(splitCases("\na.js\nb.js\n# first"), [
      { title: null, lineNumber: 2, lines: ["a.js", "b.js"] },
      { title: "first", lineNumber: 4, lines: [] },
    ]);
  });

  s.test("returns nothing for empty text", t => {
    t.same(splitCases(" \n\n"), []);
  });
});
