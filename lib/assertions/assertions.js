import { AssertionFailure, AssertionFailedError } from "#assertions/failures";

export class Assertions {
  constructor(matchers) {

  }

  assert(actual) {
    if (!actual) {
      throw new AssertionFailedError({
        failure: AssertionFailure.comparison({
          operator: 'assert',
          actual,
          expected: true,
        }),
      });
    }
  }

  equal(actual, expected) {
    if (!Object.is(actual, expected)) {
      throw new AssertionFailedError({
        failure: AssertionFailure.comparison({
          operator: 'equal',
          actual,
          expected,
        }),
      });
    }
  }
}
