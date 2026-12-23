import { AssertionFailureSerializer } from "#assertions/failures/index";

let Types = {
  sourceOverrideLoaded: 'sourceOverrideLoaded',
  fileLoadStart: 'fileLoadStart',
  testTreeReady: 'testTreeReady',
  nodeStart: 'nodeStart',
  nodeEnd: 'nodeEnd',
  error: 'error',
};

export let RuntimeEvents = {
  Types,

  sourceOverrideLoaded(file) {
    return buildEvent(Types.sourceOverrideLoaded, { file });
  },

  fileLoadStart(file) {
    return buildEvent(Types.fileLoadStart, { file });
  },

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
