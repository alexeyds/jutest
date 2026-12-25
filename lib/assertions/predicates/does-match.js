import { types } from "node:util";
import { describeType } from "#utils/describe-type";
import { AssertionArgumentError } from "#assertions/failures/index";

export function doesMatch(actual, pattern) {
  if (typeof pattern === 'string') {
    throw new AssertionArgumentError('Expected a RegExp pattern, got string. Use `includes`/`excludes` to search for a substring');
  }

  if (!types.isRegExp(pattern)) {
    throw new AssertionArgumentError(`Expected a RegExp pattern, got ${describeType(pattern)}`);
  }

  if (typeof actual !== 'string') {
    throw new AssertionArgumentError(`Expected a string to match against, got ${describeType(actual)}`);
  }

  return new RegExp(pattern).test(actual);
}
