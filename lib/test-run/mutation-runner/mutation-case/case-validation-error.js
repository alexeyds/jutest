export class CaseValidationError extends Error {
  static {
    Object.defineProperty(this.prototype, 'name', {
      value: 'CaseValidationError',
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
}
