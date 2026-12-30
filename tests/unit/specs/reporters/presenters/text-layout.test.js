import { jutest } from "jutest-stable";
import { indentText, prefixText } from "#reporters/presenters/text-layout";

jutest.describe("text layout", s => {
  s.describe("indentText", s => {
    s.test("indents every line except for empty ones", t => {
      t.equal(indentText("first\n\n  second", 2), "  first\n\n    second");
    });
  });

  s.describe("prefixText", s => {
    s.test("aligns all lines with the end of the prefix", t => {
      t.equal(prefixText("1) ", "first\n\nsecond"), "1) first\n\n   second");
    });

    s.test("keeps leading whitespace of the text", t => {
      t.equal(prefixText("got: ", "  first"), "got:   first");
    });
  });
});
