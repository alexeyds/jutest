let Types = {
  file: 'file',
  suite: 'suite',
  test: 'test',
};

export let TestNode = {
  Types,

  fromFile(file) {
    return buildNode({ type: Types.file, id: file, name: file, names: [file], fullName: file });
  },

  fromSpec(spec, { id, parentId, fullScope }) {
    return buildNode({
      type: spec.isTest() ? Types.test : Types.suite,
      id,
      parentId,
      name: spec.name,
      names: fullScope.names,
      fullName: fullScope.name,
      tags: fullScope.tags,
      location: spec.callSite.location,
    });
  },

  isFile(node) {
    return node.type === Types.file;
  },

  isSuite(node) {
    return node.type === Types.suite;
  },

  isTest(node) {
    return node.type === Types.test;
  },
};

function buildNode({ type, id, parentId=null, name, names, fullName, tags={}, location=null }) {
  return { type, id, parentId, name, names, fullName, tags, location };
}
