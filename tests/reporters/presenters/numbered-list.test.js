import { jutest } from "jutest";
import { presentNumberedList } from "#reporters/presenters/numbered-list";

jutest.describe("presentNumberedList", s => {
  s.test("numbers items under heading and aligns their details", t => {
    let text = presentNumberedList('Failures', [
      { title: "first", details: "line 1\nline 2" },
      { title: "second", details: "line 3" },
    ]);

    t.equal(text, "Failures:\n\n\n  1) first\n\n     line 1\n     line 2\n\n  2) second\n\n     line 3\n\n");
  });

  s.test("presents items without details", t => {
    t.equal(presentNumberedList('Skipped', [{ title: "first", details: null }]), "Skipped:\n\n\n  1) first\n\n");
  });
});
