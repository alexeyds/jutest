import { inspect } from "node:util";
import { serializeError } from "#utils/serialize-error";
import { AssertionFailure } from "./assertion-failure.js";
import { AssertionFailedError } from "./assertion-failed-error.js";

let INSPECT_OPTIONS = {
  depth: 10,
  sorted: true,
  compact: false,
  breakLength: 80,
  colors: false,
  maxArrayLength: 100,
  maxStringLength: 1000,
};

export let AssertionFailureSerializer = {
  serializeErrorWithFailure(thrown) {
    let assertionFailure = AssertionFailedError.isAssertionFailedError(thrown) ? AssertionFailureSerializer.serializeFailure(thrown.failure) : null;
    return { ...serializeError(thrown), assertionFailure };
  },

  serializeFailure(failure) {
    let { Kinds } = AssertionFailure;
    let { serializeErrorWithFailure, describeValue } = AssertionFailureSerializer;
    let { kind, operator } = failure;

    switch (kind) {
      case Kinds.Comparison:
        return {
          kind,
          operator,
          negated: failure.negated,
          actual: describeValue(failure.actual),
          expected: describeValue(failure.expected),
        };
      case Kinds.ErrorMismatch:
        return {
          kind,
          operator,
          wasErrorThrown: failure.wasErrorThrown,
          actual: failure.wasErrorThrown ? serializeErrorWithFailure(failure.actual) : null,
          expected: describeValue(failure.expected),
        };
      case Kinds.Timeout:
        return {
          kind,
          operator,
          timeout: failure.timeout,
          lastError: failure.lastError === undefined ? null : serializeErrorWithFailure(failure.lastError),
        };
      case Kinds.Message:
        return { kind, operator, message: failure.message ?? null };
      default:
        return { kind, operator };
    }
  },

  describeValue(value) {
    return isMultilineString(value) ? value : inspect(value, INSPECT_OPTIONS);
  },
};

function isMultilineString(value) {
  return typeof value === 'string' && value.includes('\n');
}
