import { SpecScope } from "#jutest/spec-scope/index";
import { Spec } from "#jutest/spec/index";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { CallSite } from "#utils/call-site";

export function buildTestTree(file, testNames) {
  let testNodes = testNames.map((names, index) => {
    let spec = Spec.test({ name: names.at(-1), body: () => {}, callSite: new CallSite() });
    return TestNode.fromSpec(spec, { id: `${file}#${index}`, parentId: file, fullScope: new SpecScope({ names }) });
  });

  return [TestNode.fromFile(file), ...testNodes].reduce((tree, node) => TestTree.addNode(tree, node), TestTree.empty());
}
