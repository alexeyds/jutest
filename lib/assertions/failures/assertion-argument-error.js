let assertionArgumentErrorBrand = Symbol.for('jutest.AssertionArgumentError');

export class AssertionArgumentError extends TypeError {
  static isAssertionArgumentError(error) {
    return error?.[assertionArgumentErrorBrand] === true;
  }

  static {
    Object.defineProperty(this.prototype, 'name', {
      value: 'AssertionArgumentError',
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }

  get [assertionArgumentErrorBrand]() {
    return true;
  }
}
