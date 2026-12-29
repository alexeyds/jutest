import { jutest } from "jutest-stable";
import { presentMutationsUsage } from "#cli/mutations-usage";
import { parseCase } from "#test-run/mutation-runner/mutation-case/parse-case";
import { splitCases } from "#test-run/mutation-runner/mutation-case/split-cases";

jutest.describe("presentMutationsUsage", s => {
  s.test("includes run command", t => {
    t.includes(presentMutationsUsage({ runCommand: 'bin/check-mutations' }), "bin/check-mutations <<'EOF'");
  });

  s.test("uses published command by default", t => {
    t.includes(presentMutationsUsage(), "jutest-mutations <<'EOF'");
  });

  s.test("shows an example that can be parsed", t => {
    let [, example] = presentMutationsUsage().match(/<<'EOF'\n(.*?)\nEOF\n/s);
    let [mutationCase, ...otherCases] = splitCases(example).map(parseCase);

    t.equal(mutationCase.title, "tax is not added");
    t.equal(mutationCase.mutations.length, 1);
    t.equal(mutationCase.tests.length, 1);
    t.same(otherCases, []);
  });
});
