import { jutest } from "jutest-stable";
import { parseExamplesArgs } from "#cli/parse-examples-args";
import { RunArgsError } from "#cli/parse-options";

jutest.describe("parseExamplesArgs", s => {
  s.test("returns words to filter examples by", t => {
    t.same(parseExamplesArgs(['cart', 'discount']), { config: { words: ['cart', 'discount'] }, isHelpRequested: false });
  });

  s.test("recognizes help option", t => {
    t.equal(parseExamplesArgs(['-h']).isHelpRequested, true);
  });

  s.test("throws on unknown options", t => {
    t.throws(() => parseExamplesArgs(['--missing']), RunArgsError);
  });
});
