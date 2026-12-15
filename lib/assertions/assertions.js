import { AssertionFailedError } from "#assertions/failures/index";
import { assert, refute } from "#assertions/matchers/assert";
import { equal, notEqual } from "#assertions/matchers/equal";
import { same, notSame } from "#assertions/matchers/same";
import { includes, excludes } from "#assertions/matchers/includes";
import { match, doesNotMatch } from "#assertions/matchers/match";
import { throws } from "#assertions/matchers/throws";
import { rejects } from "#assertions/matchers/rejects";
import { fail } from "#assertions/matchers/fail";

let DEFAULT_MATCHERS = [assert, refute, equal, notEqual, same, notSame, includes, excludes, match, doesNotMatch, throws, rejects, fail];

export class Assertions {
  #matchers;

  constructor(matchers=DEFAULT_MATCHERS) {
    this.#matchers = matchers;
    this.async = {};

    for (let matcher of matchers) {
      if (matcher.isAsync) {
        defineMethod(this.async, matcher.name, createAsyncAssertion(matcher));
      } else {
        defineMethod(this, matcher.name, createSyncAssertion(matcher));
      }
    }
  }

  extend(matchers) {
    return new Assertions([...this.#matchers, ...matchers]);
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
