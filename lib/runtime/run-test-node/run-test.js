import { Assertions } from "#assertions/index";
import { deepMerge } from "#utils/deep-merge";
import { isPlainObject } from "#utils/is-plain-object";
import { TestNodeResult } from "#runtime/test-node-result/index";

let DEFAULT_TIMEOUT = 5000;

export async function runTest(node, { body, scope }, { defaultTimeout=DEFAULT_TIMEOUT }={}) {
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
      let newAssigns = await setup(assigns, { tags, onCleanup: cleanup => { cleanups.push(cleanup); } });
      assigns = isPlainObject(newAssigns) ? deepMerge(assigns, newAssigns) : assigns;
    }

    await body(new Assertions(), assigns);
  }

  await captureError(() => withTimeout(runSetupsAndBody(), timeout));

  for (let teardown of teardowns.toReversed()) {
    await captureError(() => teardown(assigns, tags));
  }

  while (cleanups.length > 0) {
    let cleanup = cleanups.pop();
    await captureError(() => cleanup());
  }

  let duration = performance.now() - startedAt;

  return errors.length > 0 ? TestNodeResult.failed(node, { errors, duration }) : TestNodeResult.passed(node, { duration });
}

async function withTimeout(promise, timeout) {
  if (!Number.isFinite(timeout)) {
    return promise;
  }

  let timer;
  let timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Test timed out after ${timeout}ms`)), timeout);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}
