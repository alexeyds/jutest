import { TestTree } from "#test-run/data/test-tree/index";

export class LineFilter {
  #testTree;
  #testLines;
  #selectedNodes;

  constructor({ testTree, definitions }, { testLines={} }={}) {
    this.#testTree = testTree;
    this.#testLines = testLines;
    this.#selectedNodes = new Set(findSelectedNodes({ testTree, definitions }, testLines));
  }

  get isEmpty() {
    return Object.keys(this.#testLines).length === 0;
  }

  appliesTo(node) {
    let [rootNode] = this.#listBranch(node);
    return Object.hasOwn(this.#testLines, rootNode.id);
  }

  matches(node) {
    return this.#listBranch(node).some(branchNode => this.#selectedNodes.has(branchNode));
  }

  #listBranch(node) {
    return [...TestTree.findAncestors(this.#testTree, node), node];
  }
}

function findSelectedNodes({ testTree, definitions }, testLines) {
  return Object.entries(testLines).flatMap(([file, lines]) => {
    let fileNode = TestTree.findNode(testTree, file);
    return fileNode ? findNodesAtLines({ testTree, definitions }, fileNode, lines) : [];
  });
}

function findNodesAtLines({ testTree, definitions }, fileNode, lines) {
  let declarations = TestTree.findDescendants(testTree, fileNode).map(node => ({
    node,
    declaredAt: definitions[node.id].callSite.linesIn(fileNode.name),
  }));

  return lines.flatMap(line => {
    let precedingLines = declarations.flatMap(({ declaredAt }) => declaredAt).filter(declaredLine => declaredLine <= line);

    if (precedingLines.length === 0) {
      return [fileNode];
    }

    let nearestLine = Math.max(...precedingLines);
    return declarations.filter(({ declaredAt }) => declaredAt.includes(nearestLine)).map(({ node }) => node);
  });
}
