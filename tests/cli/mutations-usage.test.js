import { jutest } from "jutest-stable";
import { presentMutationsUsage } from "#cli/mutations-usage";

jutest.describe("presentMutationsUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentMutationsUsage({ runCommand: 'bin/check-mutations' }), "bin/check-mutations <<'EOF'");
  });

  s.test("uses published command by default", t => {
    t.includes(presentMutationsUsage(), "jutest-mutations <<'EOF'");
  });
});
