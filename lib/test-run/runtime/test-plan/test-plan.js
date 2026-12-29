import { SpecScope } from "#jutest/spec-scope/index";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";

export class TestPlan {
  testTree = TestTree.empty();
  definitions = {};

  addFile(file) {
    return this.#addNode(TestNode.fromFile(file), { body: null, scope: SpecScope.empty(), callSite: null });
  }

  addSpec(spec, parentNode) {
    let fullScope = this.definitions[parentNode.id].scope.extend(spec.scope);
    let node = TestNode.fromSpec(spec, {
      id: this.#nextChildId(parentNode),
      parentId: parentNode.id,
      fullScope,
    });

    return this.#addNode(node, { body: spec.body, scope: fullScope, callSite: spec.callSite });
  }

  merge(otherPlan) {
    this.testTree = TestTree.merge(this.testTree, otherPlan.testTree);
    this.definitions = { ...this.definitions, ...otherPlan.definitions };
  }

  filterTests(isIncluded) {
    this.testTree = TestTree.filterTests(this.testTree, isIncluded);
  }

  shuffle({ seed }) {
    this.testTree = TestTree.shuffleChildren(this.testTree, { seed });
  }

  #addNode(node, { body, scope, callSite }) {
    this.testTree = TestTree.addNode(this.testTree, node);
    this.definitions = { ...this.definitions, [node.id]: { body, scope, callSite } };

    return node;
  }

  #nextChildId(parentNode) {
    return `${parentNode.id}#${TestTree.findChildren(this.testTree, parentNode).length}`;
  }
}
