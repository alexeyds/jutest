import { inspect } from "util";

class AssertionFailedError extends Error {
  constructor(failure) {
    super();
    this.failure = failure;
  }
}

export class Assertions {
  assert(actual) {
    if (!actual) {
      throw new AssertionFailedError({
        kind: 'comparison',
        operator: 'equal',
        negated: false,
        actual,
        expected: true,
      });
    }
  }
}
