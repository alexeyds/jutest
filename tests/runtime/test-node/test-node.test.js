import { jutest } from "jutest";
import { TestNode } from "#runtime/test-node/index";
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

jutest.describe("TestNode", s => {
  s.describe("::file", s => {
    s.test("creates root node for file", t => {
      let node = TestNode.file(file);

      t.equal(node.type, TestNode.Types.file);
      t.equal(node.id, file);
      t.equal(node.file, file);
      t.equal(node.spec, null);
      t.equal(node.parent, null);
      t.same(node.children, []);
    });
  });

  s.describe("#addChildSpec", s => {
    s.test("creates test node from test spec", t => {
      let spec = testSpec();
      let node = TestNode.file(file).addChildSpec(spec);

      t.equal(node.type, TestNode.Types.test);
      t.equal(node.file, file);
      t.equal(node.spec, spec);
    });

    s.test("creates suite node from suite spec", t => {
      let spec = suiteSpec();
      let node = TestNode.file(file).addChildSpec(spec);

      t.equal(node.type, TestNode.Types.suite);
      t.equal(node.file, file);
      t.equal(node.spec, spec);
    });

    s.test("links parent and children", t => {
      let root = TestNode.file(file);
      let suite = root.addChildSpec(suiteSpec());
      let test = root.addChildSpec(testSpec());

      t.equal(suite.parent, root);
      t.equal(test.parent, root);
      t.equal(root.children.length, 2);
      t.equal(root.children[0], suite);
      t.equal(root.children[1], test);
    });

    s.test("builds ids from file and child positions", t => {
      let root = TestNode.file(file);
      root.addChildSpec(testSpec());
      let suite = root.addChildSpec(suiteSpec());
      let nestedTest = suite.addChildSpec(testSpec());

      t.equal(suite.id, `${file}#1`);
      t.equal(nestedTest.id, `${file}#1#0`);
    });
  });

  s.describe("#scope", s => {
    s.test("extends scopes of all parents with own scope", t => {
      let suiteScope = new SpecScope({ tags: { timeout: 100, speed: "slow" } });
      let suite = TestNode.file(file).addChildSpec(suiteSpec({ name: "User", scope: suiteScope }));
      let nestedSuite = suite.addChildSpec(suiteSpec({ name: "#save" }));
      let test = nestedSuite.addChildSpec(testSpec({ name: "saves user", tags: { timeout: 200 } }));

      t.same(test.scope.names, ["User", "#save", "saves user"]);
      t.same(test.scope.tags, { timeout: 200, speed: "slow" });
    });

    s.test("is empty for files", t => {
      t.same(TestNode.file(file).scope, SpecScope.empty());
    });
  });

  s.describe("#label", s => {
    s.test("returns file path for files", t => {
      t.equal(TestNode.file(file).label, file);
    });

    s.test("returns own name for specs", t => {
      let suite = TestNode.file(file).addChildSpec(suiteSpec({ name: "User" }));
      let test = suite.addChildSpec(testSpec({ name: "#save" }));

      t.equal(suite.label, "User");
      t.equal(test.label, "#save");
    });
  });

  s.describe("#location", s => {
    s.test("returns call site location", t => {
      let spec = testSpec();
      let node = TestNode.file(file).addChildSpec(spec);

      t.same(node.location, spec.callSite.location);
    });

    s.test("returns null for files", t => {
      t.equal(TestNode.file(file).location, null);
    });
  });

  s.describe("#isFile", s => {
    s.test("is true only for files", t => {
      let root = TestNode.file(file);

      t.equal(root.isFile(), true);
      t.equal(root.addChildSpec(suiteSpec()).isFile(), false);
      t.equal(root.addChildSpec(testSpec()).isFile(), false);
    });
  });

  s.describe("#isSuite", s => {
    s.test("is true only for suites", t => {
      let root = TestNode.file(file);

      t.equal(root.isSuite(), false);
      t.equal(root.addChildSpec(suiteSpec()).isSuite(), true);
      t.equal(root.addChildSpec(testSpec()).isSuite(), false);
    });
  });

  s.describe("#isTest", s => {
    s.test("is true only for tests", t => {
      let root = TestNode.file(file);

      t.equal(root.isTest(), false);
      t.equal(root.addChildSpec(suiteSpec()).isTest(), false);
      t.equal(root.addChildSpec(testSpec()).isTest(), true);
    });
  });
});
