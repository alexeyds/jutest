import { AssertionFailure, AssertionFailedError } from "#assertions/failures";

export class Assertions {
  constructor(matchers=[]) {
    this.async = {};

    for (let matcher of matchers) {
      if (matcher.isAsync) {
        defineMethod(this.async, matcher.name, createAsyncAssertion(matcher));
      } else {
        defineMethod(this, matcher.name, createSyncAssertion(matcher));
      }
    }
  }

  assert(actual) {
    if (!actual) {
      throw new AssertionFailedError({
        failure: AssertionFailure.comparison({
          operator: 'assert',
          actual,
          expected: true,
        }),
      });
    }
  }

  equal(actual, expected) {
    if (!Object.is(actual, expected)) {
      throw new AssertionFailedError({
        failure: AssertionFailure.comparison({
          operator: 'equal',
          actual,
          expected,
        }),
      });
    }
  }
}

function createSyncAssertion(matcher) {
  return nameFunction(matcher.name, (...args) => {
    throwOnFailure(matcher.run(...args));
  });
}

function createAsyncAssertion(matcher) {
  return nameFunction(matcher.name, async (...args) => {
    throwOnFailure(await matcher.run(...args));
  });
}

function nameFunction(name, func) {
  Object.defineProperty(func, 'name', { value: name });
  return func;
}

function throwOnFailure({ passed, failure }) {
  if (!passed) {
    throw new AssertionFailedError({ failure });
  }
}

function defineMethod(target, name, method) {
  Object.defineProperty(target, name, {
    value: method,
    writable: true,
    enumerable: false,
    configurable: true,
  });
}
