import { jutest } from "jutest-stable";
import { MUTATIONS_EXAMPLE, presentMutationsUsage } from "#cli/mutations-usage";
import { MutationSyntaxParser } from "#test-run/mutation-runner/mutation-file-parser/mutation-syntax-parser";

jutest.describe("presentMutationsUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentMutationsUsage({ runCommand: 'bin/check-mutations' }), "bin/check-mutations [options] [locations]");
  });

  s.test("uses published command by default", t => {
    t.includes(presentMutationsUsage(), "jutest run-mutations [options] [locations]");
  });

  s.test("includes a valid example", t => {
    let { errors, value } = MutationSyntaxParser.parse(MUTATIONS_EXAMPLE);

    t.same(errors, []);
    t.same(value.testLocations.map(({ location }) => location), ["tests/price.test.js"]);
    t.same(value.parsedCases.map(({ title }) => title), ["tax is not added"]);
    t.includes(presentMutationsUsage(), MUTATIONS_EXAMPLE);
  });
});
