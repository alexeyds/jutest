import { jutest } from "jutest-stable";
import { TestNode } from "#test-run/data/test-tree/index";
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

function nodeFromSpec(spec, params) {
  return TestNode.fromSpec(spec, { id: `${file}#0`, parentId: file, fullScope: spec.scope, ...params });
}

jutest.describe("TestNode", s => {
  s.describe("::fromFile", s => {
    s.test("creates file node without parent", t => {
      t.same(TestNode.fromFile(file), {
        type: TestNode.Types.file,
        id: file,
        parentId: null,
        name: file,
        names: [file],
        fullName: file,
        tags: {},
        location: null,
      });
    });
  });

  s.describe("::fromSpec", s => {
    s.test("creates test node from test spec", t => {
      let spec = testSpec({ name: "saves user", tags: { timeout: 100 } });
      let node = nodeFromSpec(spec);

      t.same(node, {
        type: TestNode.Types.test,
        id: `${file}#0`,
        parentId: file,
        name: "saves user",
        names: ["saves user"],
        fullName: "saves user",
        tags: { timeout: 100 },
        location: spec.callSite.location,
      });
    });

    s.test("creates suite node from suite spec", t => {
      let node = nodeFromSpec(suiteSpec());

      t.equal(node.type, TestNode.Types.suite);
    });

    s.test("uses full scope for full name and tags", t => {
      let spec = testSpec({ name: "#save", tags: { timeout: 200 } });
      let parentScope = SpecScope.named("User", { timeout: 100, speed: "slow" });
      let node = nodeFromSpec(spec, { fullScope: parentScope.extend(spec.scope) });

      t.equal(node.name, "#save");
      t.equal(node.fullName, "User#save");
      t.same(node.names, ["User", "#save"]);
      t.same(node.tags, { timeout: 200, speed: "slow" });
    });

    s.test("creates serializable node", t => {
      let node = nodeFromSpec(testSpec({ tags: { timeout: 100 } }));

      t.same(structuredClone(node), node);
    });
  });

  s.describe("::isFile", s => {
    s.test("is true only for files", t => {
      t.equal(TestNode.isFile(TestNode.fromFile(file)), true);
      t.equal(TestNode.isFile(nodeFromSpec(suiteSpec())), false);
      t.equal(TestNode.isFile(nodeFromSpec(testSpec())), false);
    });
  });

  s.describe("::isSuite", s => {
    s.test("is true only for suites", t => {
      t.equal(TestNode.isSuite(TestNode.fromFile(file)), false);
      t.equal(TestNode.isSuite(nodeFromSpec(suiteSpec())), true);
      t.equal(TestNode.isSuite(nodeFromSpec(testSpec())), false);
    });
  });

  s.describe("::isTest", s => {
    s.test("is true only for tests", t => {
      t.equal(TestNode.isTest(TestNode.fromFile(file)), false);
      t.equal(TestNode.isTest(nodeFromSpec(suiteSpec())), false);
      t.equal(TestNode.isTest(nodeFromSpec(testSpec())), true);
    });
  });
});
