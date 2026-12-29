import { shuffleBySeed } from "#utils/shuffle-by-seed";
import { TestNode } from "./test-node.js";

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

  filterTests(tree, isIncluded) {
    let includedTests = Object.values(tree.nodes).filter(node => TestNode.isTest(node) && isIncluded(node));
    let keptNodes = includedTests.flatMap(node => [...TestTree.findAncestors(tree, node), node]);
    let keptIds = new Set(keptNodes.map(({ id }) => id));

    return pickNodes(tree, id => keptIds.has(id));
  },

  shuffleChildren(tree, { seed }) {
    let shuffledChildIds = Object.entries(tree.childIds).map(([id, childIds]) => [
      id,
      shuffleBySeed(childIds, { seed, getKey: childId => TestTree.findNode(tree, childId).fullName }),
    ]);

    return { ...tree, childIds: Object.fromEntries(shuffledChildIds) };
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

  findDescendants(tree, node) {
    return TestTree.findChildren(tree, node).flatMap(child => [child, ...TestTree.findDescendants(tree, child)]);
  },

  findParent(tree, node) {
    return TestTree.findNode(tree, node.parentId);
  },

  findAncestors(tree, node) {
    let parent = TestTree.findParent(tree, node);
    return parent ? [...TestTree.findAncestors(tree, parent), parent] : [];
  },
};

function pickNodes({ rootIds, childIds, nodes }, isKept) {
  let keptChildIds = Object.entries(childIds)
    .filter(([id]) => isKept(id))
    .map(([id, ids]) => [id, ids.filter(isKept)]);

  return {
    rootIds: rootIds.filter(isKept),
    childIds: Object.fromEntries(keptChildIds),
    nodes: Object.fromEntries(Object.entries(nodes).filter(([id]) => isKept(id))),
  };
}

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
