import { jutest } from "jutest-stable";
import { parseExamplesArgs } from "#cli/parse-examples-args";
import { RunArgsError } from "#cli/parse-options";

jutest.describe("parseExamplesArgs", s => {
  s.test("returns empty config without arguments", t => {
    t.same(parseExamplesArgs([]), { config: {}, isHelpRequested: false });
  });

  s.test("returns locations", t => {
    t.same(parseExamplesArgs(['examples', 'demo']).config, { locations: ['examples', 'demo'] });
  });

  s.test("returns all filters", t => {
    t.same(parseExamplesArgs(['--filter', 'cart', '--filter', 'discount']).config, { filters: ['cart', 'discount'] });
  });

  s.test("recognizes help option", t => {
    t.equal(parseExamplesArgs(['-h']).isHelpRequested, true);
  });

  s.test("throws on unknown options", t => {
    t.throws(() => parseExamplesArgs(['--missing']), RunArgsError);
  });
});
