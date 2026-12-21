import { Assertions } from "#assertions/index";
import { deepMerge } from "#utils/deep-merge";
import { isPlainObject } from "#utils/is-plain-object";
import { runJutestUserCode } from "#utils/user-code-boundary";
import { TestNodeResult } from "#runtime/test-node-result";

export async function runTest(node, { body, scope, callSite }, { defaultTimeout=Infinity }={}) {
  let startedAt = performance.now();
  let { tags, setups, teardowns } = scope;

  if (tags.skip === true) {
    return TestNodeResult.skipped(node);
  }

  let timeout = tags.timeout ?? defaultTimeout;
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

  async function runSetupsAndBody() {
    for (let setup of setups) {
      let newAssigns = await runJutestUserCode(setup, assigns, { tags, onCleanup: cleanup => { cleanups.push(cleanup); } });
      assigns = isPlainObject(newAssigns) ? deepMerge(assigns, newAssigns) : assigns;
    }

    await runJutestUserCode(body, new Assertions(), assigns);
  }

  await captureError(() => withTimeout(runSetupsAndBody(), { timeout, callSite }));

  for (let teardown of teardowns.toReversed()) {
    await captureError(() => runJutestUserCode(teardown, assigns, tags));
  }

  while (cleanups.length > 0) {
    let cleanup = cleanups.pop();
    await captureError(() => runJutestUserCode(cleanup));
  }

  let duration = performance.now() - startedAt;

  return errors.length > 0 ? TestNodeResult.failed(node, { errors, duration }) : TestNodeResult.passed(node, { duration });
}

async function withTimeout(promise, { timeout, callSite }) {
  if (!Number.isFinite(timeout)) {
    return promise;
  }

  let timer;
  let timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(callSite.attachTo(new Error(`Test timed out after ${timeout}ms`))), timeout);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}
