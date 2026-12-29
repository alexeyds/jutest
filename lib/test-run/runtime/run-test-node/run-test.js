import { Assertions } from "#assertions/index";
import { deepMerge } from "#utils/deep-merge";
import { isPlainObject } from "#utils/is-plain-object";
import { originalTimers } from "#utils/original-timers";
import { runJutestUserCode } from "#utils/user-code-boundary";
import { TestNodeResult } from "#test-run/data/test-node-result";

export async function runTest(node, { body, scope, callSite }, { testTimeout=Infinity }={}) {
  let startedAt = originalTimers.now();
  let { tags, matchers, setups, teardowns, beforeTestAssertions, afterTestAssertions } = scope;

  if (tags.skip === true || body === null) {
    return TestNodeResult.skipped(node);
  }

  let timeout = tags.timeout ?? testTimeout;
  let assigns = {};
  let cleanups = [];
  let errors = [];

  async function captureError(fn) {
    try {
      await fn();
    } catch(error) {
      errors.push(error);
    }
  }

  async function runSetupsAndTest() {
    for (let setup of setups) {
      let newAssigns = await runJutestUserCode(setup, assigns, { tags, onCleanup: cleanup => { cleanups.push(cleanup); } });
      assigns = isPlainObject(newAssigns) ? deepMerge(assigns, newAssigns) : assigns;
    }

    let assertions = new Assertions().extend(matchers);

    for (let testFunction of [...beforeTestAssertions, body, ...afterTestAssertions]) {
      await runJutestUserCode(testFunction, assertions, assigns);
    }
  }

  await captureError(() => withTimeout(runSetupsAndTest(), { timeout, callSite }));

  for (let teardown of teardowns.toReversed()) {
    await captureError(() => runJutestUserCode(teardown, assigns, { tags }));
  }

  while (cleanups.length > 0) {
    let cleanup = cleanups.pop();
    await captureError(() => runJutestUserCode(cleanup));
  }

  let duration = originalTimers.now() - startedAt;

  return errors.length > 0 ? TestNodeResult.failed(node, { errors, duration }) : TestNodeResult.passed(node, { duration });
}

async function withTimeout(promise, { timeout, callSite }) {
  if (!Number.isFinite(timeout)) {
    return promise;
  }

  let timer;
  let timeoutPromise = new Promise((_, reject) => {
    timer = originalTimers.setTimeout(() => reject(callSite.attachTo(new Error(`Test timed out after ${timeout}ms`))), timeout);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    originalTimers.clearTimeout(timer);
  }
}
