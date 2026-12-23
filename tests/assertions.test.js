import { jutest } from "jutest";
import * as assertions from "jutest/assertions";

function blockThreadIn(place) {
  while (process.env.HANG === place);
}

blockThreadIn('file');

jutest.describe("jutest/assertions", s => {
  s.test("exports tools for building custom assertions", t => {
    t.same(Object.keys(assertions).sort(), [
      'AssertionArgumentError',
      'AssertionFailedError',
      'AssertionFailure',
      'ComparisonMatcher',
      'ErrorMatcher',
      'predicates',
    ]);
  });

  s.test("never resolves", async () => {
    // setTimeout(() => { throw new Error('123') }, 100);
    if (process.env.HANG === 'promise') {
      await new Promise(() => {});
    }
  });

  s.test("blocks the thread", () => blockThreadIn('test'));

  s.describe("with blocking setup", s => {
    s.setup(() => blockThreadIn('setup'));
    s.test("runs after setup", () => {});
  });

  s.describe("with blocking teardown", s => {
    s.teardown(() => blockThreadIn('teardown'));
    s.test("runs before teardown", () => {});
  });

  s.test("exports predicates as a module", t => {
    t.same(Object.keys(assertions.predicates).sort(), ['doesErrorMatch', 'doesInclude', 'doesMatch', 'isSame']);
  });
});
