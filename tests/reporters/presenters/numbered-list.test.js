import { jutest } from "jutest-stable";
import { presentNumberedList } from "#reporters/presenters/numbered-list";

jutest.describe("presentNumberedList", s => {
  s.test("numbers items under heading", t => {
    let text = presentNumberedList('Failures', [
      { title: "first", details: "line 1\nline 2" },
      { title: "second", details: "line 3" },
    ]);

    t.includes(text, "Failures");
    t.includes(text, "1) first");
    t.match(text, /line 1\n +line 2/);
    t.includes(text, "2) second");
    t.includes(text, "line 3");
  });

  s.test("presents items without details", t => {
    let text = presentNumberedList('Skipped', [{ title: "first", details: null }]);

    t.includes(text, "1) first");
    t.excludes(text, "null");
  });
});
