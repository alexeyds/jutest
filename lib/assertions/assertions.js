import { AssertionFailure, AssertionFailedError } from "#assertions/failures";

export class Assertions {
  assert(actual) {
    if (!actual) {
      throw new AssertionFailedError(AssertionFailure.comparison({
        operator: 'assert',
        actual,
        expected: true,
      }));
    }
  }

  equal(actual, expected) {
    if (!Object.is(actual, expected)) {
      throw new AssertionFailedError(AssertionFailure.comparison({
        operator: 'equal',
        actual,
        expected,
      }));
    }
  }
}
