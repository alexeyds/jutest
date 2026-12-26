import { jutest } from "jutest-stable";
import { presentRunUsage } from "#cli/run-usage";

jutest.describe("presentRunUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentRunUsage({ runCommand: 'bin/test' }), "bin/test [options] [locations]");
  });

  s.test("uses published command by default", t => {
    t.includes(presentRunUsage(), "jutest [options] [locations]");
  });
});
