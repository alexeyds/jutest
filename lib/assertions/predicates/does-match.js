import { types } from "node:util";
import { describeType } from "./describe-type.js";

export function doesMatch(actual, pattern) {
  if (!types.isRegExp(pattern)) {
    throw new TypeError(`Expected a RegExp pattern, got ${describeType(pattern)}`);
  }

  if (typeof actual !== 'string') {
    throw new TypeError(`Expected a string to match against, got ${describeType(actual)}`);
  }

  return new RegExp(pattern).test(actual);
}
