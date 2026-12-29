import { jutest } from "jutest-stable";
import { TestPlan } from "#test-run/runtime/test-plan/index";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { Spec } from "#jutest/spec/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { CallSite } from "#utils/call-site";

let file = "/project/user.test.js";

function testSpec(params) {
  return Spec.test({ name: "my test", body: () => {}, callSite: new CallSite(), ...params });
}

function suiteSpec(params) {
  return Spec.suite({ name: "my suite", body: () => {}, callSite: new CallSite(), ...params });
}

jutest.describe("TestPlan", s => {
  s.describe("#constructor", s => {
    s.test("creates empty plan", t => {
      let plan = new TestPlan();

      t.same(plan.testTree, TestTree.empty());
      t.same(plan.definitions, {});
    });
  });

  s.describe("#addFile", s => {
    s.test("adds file node as tree root", t => {
      let plan = new TestPlan();
      let node = plan.addFile(file);

      t.same(node, TestNode.fromFile(file));
      t.same(TestTree.findRoots(plan.testTree), [node]);
    });

    s.test("stores empty scope without a body and call site", t => {
      let plan = new TestPlan();
      let node = plan.addFile(file);

      t.same(plan.definitions[node.id], { body: null, scope: SpecScope.empty(), callSite: null });
    });
  });

  s.describe("#addSpec", s => {
    s.test("adds nodes to the tree under their parents", t => {
      let plan = new TestPlan();
      let fileNode = plan.addFile(file);
      let suiteNode = plan.addSpec(suiteSpec(), fileNode);
      let nestedTestNode = plan.addSpec(testSpec(), suiteNode);
      let testNode = plan.addSpec(testSpec(), fileNode);

      t.same(TestTree.findChildren(plan.testTree, fileNode), [suiteNode, testNode]);
      t.same(TestTree.findChildren(plan.testTree, suiteNode), [nestedTestNode]);
    });

    s.test("builds ids from parent id and child position", t => {
      let plan = new TestPlan();
      let fileNode = plan.addFile(file);
      let testNode = plan.addSpec(testSpec(), fileNode);
      let suiteNode = plan.addSpec(suiteSpec(), fileNode);
      let nestedTestNode = plan.addSpec(testSpec(), suiteNode);

      t.equal(testNode.id, `${file}#0`);
      t.equal(suiteNode.id, `${file}#1`);
      t.equal(nestedTestNode.id, `${file}#1#0`);
    });

    s.test("stores spec body and call site", t => {
      let plan = new TestPlan();
      let spec = testSpec();
      let node = plan.addSpec(spec, plan.addFile(file));

      t.equal(plan.definitions[node.id].body, spec.body);
      t.equal(plan.definitions[node.id].callSite, spec.callSite);
    });

    s.test("extends scopes of all parents with own scope", t => {
      let plan = new TestPlan();
      let suiteSetup = () => {};
      let suiteScope = new SpecScope({ tags: { timeout: 100, speed: "slow" }, setups: [suiteSetup] });
      let suiteNode = plan.addSpec(suiteSpec({ name: "User", scope: suiteScope }), plan.addFile(file));
      let nestedSuiteNode = plan.addSpec(suiteSpec({ name: "#save" }), suiteNode);
      let testNode = plan.addSpec(testSpec({ name: "saves user", tags: { timeout: 200 } }), nestedSuiteNode);
      let { scope } = plan.definitions[testNode.id];

      t.same(scope.names, ["User", "#save", "saves user"]);
      t.same(scope.tags, { timeout: 200, speed: "slow" });
      t.same(scope.setups, [suiteSetup]);
      t.equal(testNode.fullName, "User#save saves user");
      t.same(testNode.tags, { timeout: 200, speed: "slow" });
    });
  });

  s.describe("#filterTests", s => {
    s.test("only keeps matching tests in the tree", t => {
      let plan = new TestPlan();
      let fileNode = plan.addFile(file);
      let testNode = plan.addSpec(testSpec({ tags: { api: true } }), fileNode);
      plan.addSpec(testSpec(), fileNode);

      plan.filterTests(({ tags }) => tags.api);

      t.same(TestTree.findRoots(plan.testTree), [fileNode]);
      t.same(TestTree.findChildren(plan.testTree, fileNode), [testNode]);
    });
  });

  s.describe("#shuffle", s => {
    s.test("shuffles tests in the tree", t => {
      let plan = new TestPlan();
      let fileNode = plan.addFile(file);
      ["alpha", "bravo", "delta", "gamma", "omega"].forEach(name => plan.addSpec(testSpec({ name }), fileNode));
      let shuffledTree = TestTree.shuffleChildren(plan.testTree, { seed: 1 });

      plan.shuffle({ seed: 1 });

      t.same(plan.testTree, shuffledTree);
    });
  });

  s.describe("#merge", s => {
    s.test("adds tree and definitions of another plan", t => {
      let plan = new TestPlan();
      let otherPlan = new TestPlan();
      let spec = testSpec();
      let fileNode = plan.addFile(file);
      let otherFileNode = otherPlan.addFile("/project/account.test.js");
      let otherTestNode = otherPlan.addSpec(spec, otherFileNode);

      plan.merge(otherPlan);

      t.same(TestTree.findRoots(plan.testTree), [fileNode, otherFileNode]);
      t.same(TestTree.findChildren(plan.testTree, otherFileNode), [otherTestNode]);
      t.same(Object.keys(plan.definitions), [fileNode.id, otherFileNode.id, otherTestNode.id]);
      t.equal(plan.definitions[otherTestNode.id].body, spec.body);
    });
  });
});
