import { Assertions } from "#assertions/index";
import { deepMerge } from "#utils/deep-merge";
import { isPlainObject } from "#utils/is-plain-object";

export async function runTest(testNode) {
  let { spec, scope } = testNode;
  let { tags, setups, teardowns } = scope;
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

  await captureError(async () => {
    for (let setup of setups) {
      let newAssigns = await setup(assigns, { tags, onCleanup: cleanup => { cleanups.push(cleanup); } });
      assigns = isPlainObject(newAssigns) ? deepMerge(assigns, newAssigns) : assigns;
    }

    await spec.body(new Assertions(), assigns);
  });

  for (let teardown of teardowns.toReversed()) {
    await captureError(() => teardown(assigns, tags));
  }

  while (cleanups.length > 0) {
    let cleanup = cleanups.pop();
    await captureError(() => cleanup());
  }

  return errors.length > 0 ? { status: 'failed', error: errors[0] } : { status: 'passed' };
}
