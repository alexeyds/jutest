import { TestTree } from "#test-run/data/test-tree/index";

export class LineFilter {
  #testTree;
  #linesByFile;
  #selectedNodes;

  constructor({ testTree, definitions }, { testFiles=[] }={}) {
    this.#testTree = testTree;
    this.#linesByFile = groupLinesByFile(testFiles);
    this.#selectedNodes = new Set(findSelectedNodes({ testTree, definitions }, this.#linesByFile));
  }

  get isEmpty() {
    return this.#linesByFile.size === 0;
  }

  appliesTo(node) {
    let [rootNode] = this.#listBranch(node);
    return this.#linesByFile.has(rootNode.id);
  }

  matches(node) {
    return this.#listBranch(node).some(branchNode => this.#selectedNodes.has(branchNode));
  }

  #listBranch(node) {
    return [...TestTree.findAncestors(this.#testTree, node), node];
  }
}

function groupLinesByFile(testFiles) {
  let filesWithLines = testFiles.filter(({ lines }) => lines.length > 0);
  return new Map(filesWithLines.map(({ file, lines }) => [file, lines]));
}

function findSelectedNodes({ testTree, definitions }, linesByFile) {
  return [...linesByFile].flatMap(([file, lines]) => {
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
