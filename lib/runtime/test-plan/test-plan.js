import { SpecScope } from "#jutest/spec-scope/index";
import { TestNode, TestTree } from "#runtime/test-tree/index";

export class TestPlan {
  testTree = TestTree.empty();
  definitions = {};

  addFile(file) {
    return this.#addNode(TestNode.fromFile(file), { body: null, scope: SpecScope.empty() });
  }

  addSpec(spec, parentNode) {
    let fullScope = this.definitions[parentNode.id].scope.extend(spec.scope);
    let node = TestNode.fromSpec(spec, {
      id: this.#nextChildId(parentNode),
      parentId: parentNode.id,
      fullScope,
    });

    return this.#addNode(node, { body: spec.body, scope: fullScope });
  }

  merge(otherPlan) {
    this.testTree = TestTree.merge(this.testTree, otherPlan.testTree);
    this.definitions = { ...this.definitions, ...otherPlan.definitions };
  }

  #addNode(node, { body, scope }) {
    this.testTree = TestTree.addNode(this.testTree, node);
    this.definitions = { ...this.definitions, [node.id]: { body, scope } };

    return node;
  }

  #nextChildId(parentNode) {
    return `${parentNode.id}#${TestTree.findChildren(this.testTree, parentNode).length}`;
  }
}
