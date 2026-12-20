export function isPlainObject(value) {
  return typeof value === 'object'
    && value !== null
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}
