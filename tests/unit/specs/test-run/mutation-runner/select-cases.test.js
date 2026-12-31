import { jutest } from "jutest-stable";
import { selectCases } from "#test-run/mutation-runner/select-cases";

function selectTitles(lines) {
  let parsedCases = [
    { title: "free", lineNumber: 4 },
    { title: "no tax", lineNumber: 12 },
    { title: "no discount", lineNumber: 20 },
  ];

  return selectCases(parsedCases, { lines }).map(({ title }) => title);
}

jutest("selectCases", s => {
  s.test("returns all cases without lines", t => {
    t.same(selectTitles([]), ["free", "no tax", "no discount"]);
  });

  s.test("returns the case with its title at the line", t => {
    t.same(selectTitles([12]), ["no tax"]);
  });

  s.test("returns the nearest case above the line", t => {
    t.same(selectTitles([19]), ["no tax"]);
  });

  s.test("returns each case once for multiple lines, in the order of the file", t => {
    t.same(selectTitles([25, 4, 6]), ["free", "no discount"]);
  });

  s.test("returns all cases if a line is above the first one", t => {
    t.same(selectTitles([2, 12]), ["free", "no tax", "no discount"]);
  });
});
