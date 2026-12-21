import { AssertionFailureSerializer } from "#assertions/failures/index";

let Types = {
  testTreeReady: 'testTreeReady',
  testStart: 'testStart',
  testEnd: 'testEnd',
  error: 'error',
};

export let RuntimeEvents = {
  Types,

  testTreeReady(testTree, fileLoadDurations) {
    return buildEvent(Types.testTreeReady, { testTree, fileLoadDurations });
  },

  testStart(node) {
    return buildEvent(Types.testStart, { node });
  },

  testEnd(testResult) {
    return buildEvent(Types.testEnd, { testResult });
  },

  error(title, cause=null) {
    return buildEvent(Types.error, { title, error: cause === null ? null : AssertionFailureSerializer.serializeErrorWithFailure(cause) });
  },
};

function buildEvent(type, payload) {
  return { type, payload };
}
