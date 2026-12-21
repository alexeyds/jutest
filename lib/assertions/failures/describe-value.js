import { inspect } from "node:util";

let INSPECT_OPTIONS = {
  depth: 10,
  sorted: true,
  compact: false,
  breakLength: 80,
  colors: false,
  maxArrayLength: 100,
  maxStringLength: 1000,
};

export function describeValue(value) {
  return isMultilineString(value) ? value : inspect(value, INSPECT_OPTIONS);
}

function isMultilineString(value) {
  return typeof value === 'string' && value.includes('\n');
}
