import { AssertionFailure } from "#assertions/failures/index";
import { prefixText } from "./text-layout.js";

let { Kinds } = AssertionFailure;

export function presentAssertionFailure({ message, assertionFailure }) {
  switch (assertionFailure.kind) {
    case Kinds.Comparison:
      return presentComparison(assertionFailure);
    case Kinds.ErrorMismatch:
      return presentErrorMismatch(assertionFailure);
    case Kinds.Timeout:
      return presentTimeout(message, assertionFailure);
    default:
      return message;
  }
}

function presentComparison({ operator, negated, actual, expected }) {
  let expectedPrefix = negated ? 'expected: not ' : 'expected: ';
  return presentExpectedAndGot({ operator, expectedPrefix, expected, got: actual });
}

function presentErrorMismatch({ operator, wasErrorThrown, actual, expected }) {
  if (wasErrorThrown) {
    return presentExpectedAndGot({ operator, expectedPrefix: 'expected: ', expected, got: actual.header });
  }

  let expectedError = expected === 'undefined' ? 'an error' : expected;
  return withOperator(`expected ${expectedError}, but no error was thrown`, operator);
}

function presentTimeout(message, { lastError }) {
  return lastError ? `${message}\n\n${prefixText('last error: ', lastError.header)}` : message;
}

function presentExpectedAndGot({ operator, expectedPrefix, expected, got }) {
  let expectedText = prefixText(expectedPrefix, expected);
  let gotText = prefixText('     got: ', got);

  return withOperator(`${expectedText}\n${gotText}`, operator);
}

function withOperator(text, operator) {
  return `${text}\n\n(operator: ${operator})`;
}
