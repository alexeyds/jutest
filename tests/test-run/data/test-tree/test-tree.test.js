import { jutest } from "jutest-stable";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { Spec } from "#jutest/spec/index";
import { CallSite } from "#utils/call-site";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

let file = TestNode.fromFile("/project/user.test.js");
let suite = suiteNode({ id: `${file.id}#0`, parentId: file.id });
let nestedTest = testNode({ id: `${suite.id}#0`, parentId: suite.id });
let test = testNode({ id: `${file.id}#1`, parentId: file.id });

function testNode(params) {
  return nodeFromSpec(Spec.test({ name: "my test", body: () => {}, callSite: new CallSite() }), params);
}

function suiteNode(params) {
  return nodeFromSpec(Spec.suite({ name: "my suite", body: () => {}, callSite: new CallSite() }), params);
}

function nodeFromSpec(spec, { id, parentId }) {
  return TestNode.fromSpec(spec, { id, parentId, fullScope: spec.scope });
}

function buildTree(nodes) {
  return nodes.reduce(TestTree.addNode, TestTree.empty());
}

jutest.describe("TestTree", s => {
  s.describe("::empty", s => {
    s.test("creates tree without nodes", t => {
      t.same(TestTree.empty(), { rootIds: [], childIds: {}, nodes: {} });
    });
  });

  s.describe("::addNode", s => {
    s.test("adds node without parent as root", t => {
      let tree = TestTree.addNode(TestTree.empty(), file);

      t.same(tree, {
        rootIds: [file.id],
        childIds: { [file.id]: [] },
        nodes: { [file.id]: file },
      });
    });

    s.test("links node to its parent", t => {
      let tree = buildTree([file, suite, test]);

      t.same(tree, {
        rootIds: [file.id],
        childIds: { [file.id]: [suite.id, test.id], [suite.id]: [], [test.id]: [] },
        nodes: { [file.id]: file, [suite.id]: suite, [test.id]: test },
      });
    });

    s.test("doesn't change original tree", t => {
      let tree = buildTree([file]);
      TestTree.addNode(tree, suite);

      t.same(tree, buildTree([file]));
    });

    s.test("throws if parent is not in the tree", t => {
      t.throws(() => TestTree.addNode(TestTree.empty(), suite), /is not in the tree/);
    });
  });

  s.describe("::merge", s => {
    s.test("combines nodes of both trees keeping order of roots", t => {
      let otherFile = TestNode.fromFile("/project/account.test.js");
      let otherTest = testNode({ id: `${otherFile.id}#0`, parentId: otherFile.id });
      let tree = TestTree.merge(buildTree([file, suite]), buildTree([otherFile, otherTest]));

      t.same(tree, buildTree([file, suite, otherFile, otherTest]));
    });
  });

  s.describe("::filterTests", s => {
    s.test("keeps matching tests with their parents", t => {
      let tree = buildTree([file, suite, nestedTest, test]);

      t.same(TestTree.filterTests(tree, node => node.id === nestedTest.id), buildTree([file, suite, nestedTest]));
    });

    s.test("removes suites and files without matching tests", t => {
      let emptyFile = TestNode.fromFile("/project/account.test.js");
      let tree = buildTree([file, suite, nestedTest, test, emptyFile]);

      t.same(TestTree.filterTests(tree, node => node.id === test.id), buildTree([file, test]));
      t.same(TestTree.filterTests(tree, () => false), TestTree.empty());
    });

    s.test("only checks tests", t => {
      let checkedNodes = [];
      let tree = buildTree([file, suite, nestedTest, test]);

      TestTree.filterTests(tree, node => checkedNodes.push(node));

      t.same(checkedNodes, [nestedTest, test]);
    });

    s.test("doesn't change original tree", t => {
      let tree = buildTree([file, suite, nestedTest, test]);
      TestTree.filterTests(tree, () => false);

      t.same(tree, buildTree([file, suite, nestedTest, test]));
    });
  });

  s.describe("::shuffleChildren", s => {
    s.test("shuffles children of every node without moving them to other parents", t => {
      let names = ["alpha", "bravo", "delta", "gamma", "omega"];
      let buildTests = parent => names.map((name, index) => ({ ...testNode({ id: `${parent.id}#${index}`, parentId: parent.id }), fullName: name }));
      let otherSuite = suiteNode({ id: `${file.id}#other`, parentId: file.id });
      let tree = buildTree([file, suite, otherSuite, ...buildTests(suite), ...buildTests(otherSuite)]);
      let shuffled = TestTree.shuffleChildren(tree, { seed: 1 });
      let expectedNames = shuffleBySeed(names, { seed: 1, getKey: name => name });

      t.same(shuffled.nodes, tree.nodes);
      t.same(shuffled.rootIds, tree.rootIds);

      for (let parent of [suite, otherSuite]) {
        let children = TestTree.findChildren(shuffled, parent);

        t.same(children.map(({ fullName }) => fullName), expectedNames);
        t.assert(children.every(({ parentId }) => parentId === parent.id));
      }
    });
  });

  s.describe("::findNode", s => {
    s.test("returns node by id", t => {
      t.same(TestTree.findNode(buildTree([file, suite]), suite.id), suite);
    });

    s.test("returns null for unknown id", t => {
      t.equal(TestTree.findNode(buildTree([file]), suite.id), null);
    });
  });

  s.describe("::findRoots", s => {
    s.test("returns only nodes without parent", t => {
      let otherFile = TestNode.fromFile("/project/account.test.js");

      t.same(TestTree.findRoots(buildTree([file, suite, otherFile])), [file, otherFile]);
    });
  });

  s.describe("::findChildren", s => {
    s.test("returns direct children in order they were added", t => {
      let tree = buildTree([file, suite, nestedTest, test]);

      t.same(TestTree.findChildren(tree, file), [suite, test]);
    });

    s.test("returns empty array for nodes without children", t => {
      t.same(TestTree.findChildren(buildTree([file, test]), test), []);
    });
  });

  s.describe("::findDescendants", s => {
    s.test("returns all nested nodes in order", t => {
      let tree = buildTree([file, suite, nestedTest, test]);

      t.same(TestTree.findDescendants(tree, file), [suite, nestedTest, test]);
      t.same(TestTree.findDescendants(tree, test), []);
    });
  });

  s.describe("::findParent", s => {
    s.test("returns parent node", t => {
      t.same(TestTree.findParent(buildTree([file, suite, nestedTest]), nestedTest), suite);
    });

    s.test("returns null for roots", t => {
      t.equal(TestTree.findParent(buildTree([file]), file), null);
    });
  });

  s.describe("::findAncestors", s => {
    s.test("returns all parents starting from the root", t => {
      let tree = buildTree([file, suite, nestedTest]);

      t.same(TestTree.findAncestors(tree, nestedTest), [file, suite]);
    });

    s.test("returns empty array for roots", t => {
      t.same(TestTree.findAncestors(buildTree([file]), file), []);
    });
  });
});
