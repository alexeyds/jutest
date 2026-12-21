import { AssertionFailure } from "./assertion-failure.js";

let assertionFailedErrorBrand = Symbol.for('jutest.AssertionFailedError');

export class AssertionFailedError extends Error {
  static isAssertionFailedError(error) {
    return error?.[assertionFailedErrorBrand] === true;
  }

  static {
    Object.defineProperty(this.prototype, 'name', {
      value: 'AssertionFailedError',
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }

  constructor({ failure }) {
    super(summarizeFailure(failure));
    this.failure = failure;
  }

  get [assertionFailedErrorBrand]() {
    return true;
  }
}

function summarizeFailure(failure) {
  let { Kinds } = AssertionFailure;
  let failedSummary = `${failure.operator} assertion failed`;

  switch (failure.kind) {
    case Kinds.ErrorMismatch:
      return `${failedSummary}: ${failure.wasErrorThrown ? 'error did not match' : 'no error was thrown'}`;
    case Kinds.Timeout:
      return `${failure.operator} assertion timed out after ${failure.timeout}ms`;
    case Kinds.Message:
      return failure.message || failedSummary;
    default:
      return failedSummary;
  }
}
