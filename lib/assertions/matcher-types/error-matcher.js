import { AssertionFailure, AssertionArgumentError } from "#assertions/failures/index";
import { describeType } from "#utils/describe-type";

export class ErrorMatcher {
  #match;

  static async(name, options) {
    return new ErrorMatcher(name, { ...options, isAsync: true });
  }

  constructor(name, { match, isAsync=false }) {
    this.name = name;
    this.isAsync = isAsync;
    this.#match = match;
  }

  run(subject, expected) {
    if (this.isAsync) {
      return captureRejection(subject).then(outcome => this.#matchOutcome(outcome, expected));
    }

    return this.#matchOutcome(captureThrow(subject), expected);
  }

  #matchOutcome({ wasErrorThrown, error }, expected) {
    let passed = wasErrorThrown && !!this.#match(error, expected);

    return {
      passed,
      failure: passed ? null : AssertionFailure.errorMismatch({
        operator: this.name,
        wasErrorThrown,
        actual: error,
        expected,
      }),
    };
  }
}

function captureThrow(func) {
  if (typeof func !== 'function') {
    throw new AssertionArgumentError(`Expected a function to call, got ${describeType(func)}`);
  }

  try {
    func();
    return { wasErrorThrown: false, error: undefined };
  } catch (error) {
    return { wasErrorThrown: true, error };
  }
}

async function captureRejection(promiseOrFunc) {
  try {
    await (typeof promiseOrFunc === 'function' ? promiseOrFunc() : promiseOrFunc);
    return { wasErrorThrown: false, error: undefined };
  } catch (error) {
    return { wasErrorThrown: true, error };
  }
}
