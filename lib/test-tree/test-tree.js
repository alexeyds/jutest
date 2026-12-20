export function empty() {
  return { rootIds: [], childIds: {}, nodes: {} };
}

export function addNode(tree, node) {
  let { rootIds, childIds, nodes } = linkToParent(tree, node);

  return {
    rootIds,
    childIds: { ...childIds, [node.id]: [] },
    nodes: { ...nodes, [node.id]: node },
  };
}

export function merge(tree, otherTree) {
  return {
    rootIds: [...tree.rootIds, ...otherTree.rootIds],
    childIds: { ...tree.childIds, ...otherTree.childIds },
    nodes: { ...tree.nodes, ...otherTree.nodes },
  };
}

export function findNode(tree, id) {
  return tree.nodes[id] ?? null;
}

export function findRoots(tree) {
  return tree.rootIds.map(id => findNode(tree, id));
}

export function findChildren(tree, node) {
  return tree.childIds[node.id].map(id => findNode(tree, id));
}

export function findParent(tree, node) {
  return findNode(tree, node.parentId);
}

export function findAncestors(tree, node) {
  let parent = findParent(tree, node);
  return parent ? [...findAncestors(tree, parent), parent] : [];
}

function linkToParent(tree, { id, parentId }) {
  if (parentId === null) {
    return { ...tree, rootIds: [...tree.rootIds, id] };
  }

  if (!findNode(tree, parentId)) {
    throw new Error(`Can't add node "${id}", its parent "${parentId}" is not in the tree`);
  }

  let siblingIds = tree.childIds[parentId];
  return { ...tree, childIds: { ...tree.childIds, [parentId]: [...siblingIds, id] } };
}
