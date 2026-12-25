import { AssertionFailedError, AssertionArgumentError } from "#assertions/failures/index";
import { CallSite } from "#utils/call-site";
import { assert, refute } from "#assertions/matchers/assert";
import { equal, notEqual } from "#assertions/matchers/equal";
import { same, notSame } from "#assertions/matchers/same";
import { includes, excludes } from "#assertions/matchers/includes";
import { match, doesNotMatch } from "#assertions/matchers/match";
import { throws } from "#assertions/matchers/throws";
import { rejects } from "#assertions/matchers/rejects";
import { passesEventually } from "#assertions/matchers/passes-eventually";
import { fail } from "#assertions/matchers/fail";

let DEFAULT_MATCHERS = [assert, refute, equal, notEqual, same, notSame, includes, excludes, match, doesNotMatch, throws, rejects, passesEventually, fail];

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
  let assertion = nameFunction(matcher.name, (...args) => {
    let callSite = new CallSite(assertion);

    try {
      throwOnFailure(matcher.run(...args), callSite);
    } catch (error) {
      throw attachToArgumentError(error, callSite);
    }
  });

  return assertion;
}

function createAsyncAssertion(matcher) {
  let assertion = nameFunction(matcher.name, async (...args) => {
    let callSite = new CallSite(assertion);

    try {
      throwOnFailure(await matcher.run(...args), callSite);
    } catch (error) {
      throw attachToArgumentError(error, callSite);
    }
  });

  return assertion;
}

function nameFunction(name, func) {
  Object.defineProperty(func, 'name', { value: name });
  return func;
}

function throwOnFailure({ passed, failure }, callSite) {
  if (!passed) {
    throw callSite.attachTo(new AssertionFailedError({ failure }));
  }
}

function attachToArgumentError(error, callSite) {
  return AssertionArgumentError.isAssertionArgumentError(error) ? callSite.attachTo(error) : error;
}

function defineMethod(target, name, method) {
  Object.defineProperty(target, name, {
    value: method,
    writable: true,
    enumerable: false,
    configurable: true,
  });
}
