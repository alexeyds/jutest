export function describeType(value) {
  if (value === null) {
    return 'null';
  } else if (typeof value === 'object') {
    return value.constructor?.name ?? 'Object';
  } else {
    return typeof value;
  }
}
