import { AssertionFailureSerializer } from "#assertions/failures/index";

let Types = {
  testTreeReady: 'testTreeReady',
  nodeStart: 'nodeStart',
  nodeEnd: 'nodeEnd',
  error: 'error',
};

export let RuntimeEvents = {
  Types,

  testTreeReady(testTree, fileLoadDurations) {
    return buildEvent(Types.testTreeReady, { testTree, fileLoadDurations });
  },

  nodeStart(node) {
    return buildEvent(Types.nodeStart, { node });
  },

  nodeEnd(nodeResult) {
    return buildEvent(Types.nodeEnd, { nodeResult });
  },

  error(title, cause=null) {
    return buildEvent(Types.error, { title, error: cause === null ? null : AssertionFailureSerializer.serializeErrorWithFailure(cause) });
  },
};

function buildEvent(type, payload) {
  return { type, payload };
}
