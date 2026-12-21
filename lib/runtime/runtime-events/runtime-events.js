import { AssertionFailureSerializer } from "#assertions/failures/index";

export let Types = {
  testTreeReady: 'testTreeReady',
  testStart: 'testStart',
  testEnd: 'testEnd',
  error: 'error',
};

export function testTreeReady(testTree) {
  return buildEvent(Types.testTreeReady, { testTree });
}

export function testStart(node) {
  return buildEvent(Types.testStart, { node });
}

export function testEnd(testResult) {
  return buildEvent(Types.testEnd, { testResult });
}

export function error(title, cause=null) {
  return buildEvent(Types.error, { title, error: cause === null ? null : AssertionFailureSerializer.serializeErrorWithFailure(cause) });
}

function buildEvent(type, payload) {
  return { type, payload };
}
