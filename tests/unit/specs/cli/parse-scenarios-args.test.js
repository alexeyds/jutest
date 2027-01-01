import { jutest } from "jutest-stable";
import { parseScenariosArgs } from "#cli/parse-scenarios-args";
import { RunArgsError } from "#cli/parse-options";

jutest.describe("parseScenariosArgs", s => {
  s.test("returns empty config without arguments", t => {
    t.same(parseScenariosArgs([]), { config: {}, isHelpRequested: false });
  });

  s.test("returns locations", t => {
    t.same(parseScenariosArgs(['scenarios', 'demo']).config, { locations: ['scenarios', 'demo'] });
  });

  s.test("returns all filters", t => {
    t.same(parseScenariosArgs(['--filter', 'cart', '--filter', 'discount']).config, { filters: ['cart', 'discount'] });
  });

  s.test("recognizes help option", t => {
    t.equal(parseScenariosArgs(['-h']).isHelpRequested, true);
  });

  s.test("throws on unknown options", t => {
    t.throws(() => parseScenariosArgs(['--missing']), RunArgsError);
  });
});
