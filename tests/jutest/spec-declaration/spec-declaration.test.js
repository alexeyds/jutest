import { jutest } from "jutest";
import { SpecDeclaration } from "#jutest/spec-declaration/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { CallSite } from "#utils/call-site";

jutest.describe("SpecDeclaration", s => {
  s.describe("#constructor", s => {
    s.test("assigns given fields", t => {
      let scope = SpecScope.named("my test");
      let body = () => {};
      let callSite = new CallSite();
      let declaration = new SpecDeclaration({ type: SpecDeclaration.Types.test, scope, body, callSite });

      t.equal(declaration.type, SpecDeclaration.Types.test);
      t.equal(declaration.scope, scope);
      t.equal(declaration.body, body);
      t.equal(declaration.callSite, callSite);
    });
  });

  s.describe("::test", s => {
    s.test("declares test with given fields", t => {
      let body = () => {};
      let callSite = new CallSite();
      let declaration = SpecDeclaration.test({ name: "my test", body, callSite });

      t.equal(declaration.type, SpecDeclaration.Types.test);
      t.same(declaration.scope.names, ["my test"]);
      t.equal(declaration.body, body);
      t.equal(declaration.callSite, callSite);
    });

    s.test("appends name to given scope", t => {
      let scope = new SpecScope({ names: ["API"], tags: { timeout: 100 } });
      let declaration = SpecDeclaration.test({ name: "my test", scope });

      t.same(declaration.scope.names, ["API", "my test"]);
      t.same(declaration.scope.tags, { timeout: 100 });
    });

    s.test("adds given tags to scope", t => {
      let scope = new SpecScope({ tags: { timeout: 100, slow: true } });
      let declaration = SpecDeclaration.test({ name: "my test", tags: { timeout: 200 }, scope });

      t.same(declaration.scope.tags, { timeout: 200, slow: true });
    });
  });

  s.describe("::suite", s => {
    s.test("declares suite with given fields", t => {
      let body = () => {};
      let callSite = new CallSite();
      let declaration = SpecDeclaration.suite({ name: "my suite", body, callSite });

      t.equal(declaration.type, SpecDeclaration.Types.suite);
      t.same(declaration.scope.names, ["my suite"]);
      t.equal(declaration.body, body);
      t.equal(declaration.callSite, callSite);
    });

    s.test("appends name to given scope", t => {
      let scope = new SpecScope({ names: ["API"] });
      let declaration = SpecDeclaration.suite({ name: "my suite", scope });

      t.same(declaration.scope.names, ["API", "my suite"]);
    });

    s.test("adds given tags to scope", t => {
      let declaration = SpecDeclaration.suite({ name: "my suite", tags: { timeout: 200 } });

      t.same(declaration.scope.tags, { timeout: 200 });
    });
  });

  s.describe("#name", s => {
    s.test("returns scope name", t => {
      let scope = new SpecScope({ names: ["API"] });
      let declaration = SpecDeclaration.test({ name: "#create", scope });

      t.equal(declaration.name, "API#create");
    });
  });

  s.describe("#updateScope", s => {
    s.test("returns declaration with updated scope", t => {
      let setup = () => {};
      let declaration = SpecDeclaration.suite({ name: "my suite", body: () => {}, callSite: new CallSite() });

      let updated = declaration.updateScope(scope => scope.extend(new SpecScope({ setups: [setup] })));

      t.same(updated.scope.names, ["my suite"]);
      t.same(updated.scope.setups, [setup]);
      t.equal(updated.type, declaration.type);
      t.equal(updated.body, declaration.body);
      t.equal(updated.callSite, declaration.callSite);
    });

    s.test("does not modify original declaration", t => {
      let declaration = SpecDeclaration.suite({ name: "my suite" });

      declaration.updateScope(scope => scope.extend(SpecScope.named("other")));

      t.same(declaration.scope.names, ["my suite"]);
    });
  });

  s.describe("#isTest", s => {
    s.test("is true only for tests", t => {
      t.equal(SpecDeclaration.test({ name: "my test" }).isTest(), true);
      t.equal(SpecDeclaration.suite({ name: "my suite" }).isTest(), false);
    });
  });

  s.describe("#isSuite", s => {
    s.test("is true only for suites", t => {
      t.equal(SpecDeclaration.suite({ name: "my suite" }).isSuite(), true);
      t.equal(SpecDeclaration.test({ name: "my test" }).isSuite(), false);
    });
  });
});
