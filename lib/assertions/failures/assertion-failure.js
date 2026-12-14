export class AssertionFailure {
  static Kinds = Object.freeze({
    Comparison: 'comparison',
    ErrorMismatch: 'error-mismatch',
    Timeout: 'timeout',
    Message: 'message',
  });

  static comparison({ operator, negated=false, actual, expected }) {
    return new AssertionFailure({
      kind: AssertionFailure.Kinds.Comparison,
      operator,
      negated,
      actual,
      expected,
    });
  }

  static errorMismatch({ operator, wasErrorThrown, actual, expected }) {
    return new AssertionFailure({
      kind: AssertionFailure.Kinds.ErrorMismatch,
      operator,
      wasErrorThrown,
      actual,
      expected,
    });
  }

  static timeout({ operator, timeout, lastError }) {
    return new AssertionFailure({
      kind: AssertionFailure.Kinds.Timeout,
      operator,
      timeout,
      lastError,
    });
  }

  constructor({ kind, ...attributes }) {
    this.kind = kind;
    Object.assign(this, attributes);
  }
}
