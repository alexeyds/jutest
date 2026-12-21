export let TestTree = {
  empty() {
    return { rootIds: [], childIds: {}, nodes: {} };
  },

  addNode(tree, node) {
    let { rootIds, childIds, nodes } = linkToParent(tree, node);

    return {
      rootIds,
      childIds: { ...childIds, [node.id]: [] },
      nodes: { ...nodes, [node.id]: node },
    };
  },

  merge(tree, otherTree) {
    return {
      rootIds: [...tree.rootIds, ...otherTree.rootIds],
      childIds: { ...tree.childIds, ...otherTree.childIds },
      nodes: { ...tree.nodes, ...otherTree.nodes },
    };
  },

  findNode(tree, id) {
    return tree.nodes[id] ?? null;
  },

  findRoots(tree) {
    return tree.rootIds.map(id => TestTree.findNode(tree, id));
  },

  findChildren(tree, node) {
    return tree.childIds[node.id].map(id => TestTree.findNode(tree, id));
  },

  findParent(tree, node) {
    return TestTree.findNode(tree, node.parentId);
  },

  findAncestors(tree, node) {
    let parent = TestTree.findParent(tree, node);
    return parent ? [...TestTree.findAncestors(tree, parent), parent] : [];
  },
};

function linkToParent(tree, { id, parentId }) {
  if (parentId === null) {
    return { ...tree, rootIds: [...tree.rootIds, id] };
  }

  if (!TestTree.findNode(tree, parentId)) {
    throw new Error(`Can't add node "${id}", its parent "${parentId}" is not in the tree`);
  }

  let siblingIds = tree.childIds[parentId];
  return { ...tree, childIds: { ...tree.childIds, [parentId]: [...siblingIds, id] } };
}
