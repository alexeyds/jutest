import { jutest } from "jutest-stable";
import { presentScenariosUsage } from "#cli/scenarios-usage";

jutest.describe("presentScenariosUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentScenariosUsage({ runCommand: 'yarn run-scenarios' }), "yarn run-scenarios [options] [locations]");
  });

  s.test("uses published command by default", t => {
    t.includes(presentScenariosUsage(), "jutest run-scenarios [options] [locations]");
  });
});
