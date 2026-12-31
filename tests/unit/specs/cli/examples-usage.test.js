import { jutest } from "jutest-stable";
import { presentExamplesUsage } from "#cli/examples-usage";

jutest.describe("presentExamplesUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentExamplesUsage({ runCommand: 'yarn run-examples' }), "yarn run-examples [options] [locations]");
  });

  s.test("uses published command by default", t => {
    t.includes(presentExamplesUsage(), "jutest run-examples [options] [locations]");
  });
});
