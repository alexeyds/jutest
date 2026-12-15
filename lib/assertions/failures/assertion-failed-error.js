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
    super();
    this.failure = failure;
  }

  get [assertionFailedErrorBrand]() {
    return true;
  }
}
