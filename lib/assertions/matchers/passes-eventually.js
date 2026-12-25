import { AssertionArgumentError, AssertionFailure } from "#assertions/failures/index";
import { describeType } from "#utils/describe-type";
import { originalTimers } from "#utils/original-timers";

export let passesEventually = {
  name: 'passesEventually',
  isAsync: true,
  run: runUntilPassed,
};

async function runUntilPassed(func, { timeout=500, interval=0 }={}) {
  if (typeof func !== 'function') {
    throw new AssertionArgumentError(`Expected a function to call, got ${describeType(func)}`);
  }

  let lastError;
  let isTimedOut = false;
  let timer;

  async function retryUntilPassed() {
    while (!isTimedOut) {
      try {
        await func();
        return true;
      } catch(error) {
        lastError = error;
        await wait(interval);
      }
    }

    return false;
  }

  let timeoutPromise = new Promise(resolve => {
    timer = originalTimers.setTimeout(() => {
      isTimedOut = true;
      resolve(false);
    }, timeout);
  });

  let passed = await Promise.race([retryUntilPassed(), timeoutPromise]);
  originalTimers.clearTimeout(timer);

  return {
    passed,
    failure: passed ? null : AssertionFailure.timeout({ operator: 'passesEventually', timeout, lastError }),
  };
}

function wait(milliseconds) {
  return new Promise(resolve => originalTimers.setTimeout(resolve, milliseconds));
}
