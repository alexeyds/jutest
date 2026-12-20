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
  return buildEvent(Types.error, { title, error: cause === null ? null : serializeError(cause) });
}

function buildEvent(type, payload) {
  return { type, payload };
}

function serializeError(thrownValue) {
  if (Error.isError(thrownValue)) {
    return { message: thrownValue.message, stack: thrownValue.stack ?? null };
  } else {
    return { message: String(thrownValue), stack: null };
  }
}
