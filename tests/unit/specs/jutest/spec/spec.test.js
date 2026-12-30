import { jutest } from "jutest-stable";
import { Spec } from "#jutest/spec/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { CallSite } from "#utils/call-site";

jutest.describe("Spec", s => {
  s.describe("#constructor", s => {
    s.test("assigns given fields", t => {
      let scope = SpecScope.named("my test");
      let body = () => {};
      let callSite = new CallSite();
      let spec = new Spec({ type: Spec.Types.test, scope, body, callSite });

      t.equal(spec.type, Spec.Types.test);
      t.equal(spec.scope, scope);
      t.equal(spec.body, body);
      t.equal(spec.callSite, callSite);
    });
  });

  s.describe("::test", s => {
    s.test("declares test with given fields", t => {
      let body = () => {};
      let callSite = new CallSite();
      let spec = Spec.test({ name: "my test", body, callSite });

      t.equal(spec.type, Spec.Types.test);
      t.same(spec.scope.names, ["my test"]);
      t.equal(spec.body, body);
      t.equal(spec.callSite, callSite);
    });

    s.test("appends name to given scope", t => {
      let scope = new SpecScope({ names: ["API"], tags: { timeout: 100 } });
      let spec = Spec.test({ name: "my test", scope });

      t.same(spec.scope.names, ["API", "my test"]);
      t.same(spec.scope.tags, { timeout: 100 });
    });

    s.test("adds given tags to scope", t => {
      let scope = new SpecScope({ tags: { timeout: 100, speed: "slow" } });
      let spec = Spec.test({ name: "my test", tags: { timeout: 200 }, scope });

      t.same(spec.scope.tags, { timeout: 200, speed: "slow" });
    });
  });

  s.describe("missing name and body", s => {
    s.test("gives unnamed tests a default name", t => {
      t.same(Spec.test({}).scope.names, ["(unnamed)"]);
      t.same(Spec.test({ name: "" }).scope.names, ["(unnamed)"]);
    });

    s.test("leaves unnamed suites without a name", t => {
      t.same(Spec.suite({}).scope.names, []);
      t.equal(Spec.suite({}).name, "");
    });

    s.test("defaults body to null", t => {
      t.equal(Spec.test({ name: "my test" }).body, null);
      t.equal(Spec.suite({ name: "my suite" }).body, null);
    });
  });

  s.describe("::suite", s => {
    s.test("declares suite with given fields", t => {
      let body = () => {};
      let callSite = new CallSite();
      let spec = Spec.suite({ name: "my suite", body, callSite });

      t.equal(spec.type, Spec.Types.suite);
      t.same(spec.scope.names, ["my suite"]);
      t.equal(spec.body, body);
      t.equal(spec.callSite, callSite);
    });

    s.test("appends name to given scope", t => {
      let scope = new SpecScope({ names: ["API"] });
      let spec = Spec.suite({ name: "my suite", scope });

      t.same(spec.scope.names, ["API", "my suite"]);
    });

    s.test("adds given tags to scope", t => {
      let spec = Spec.suite({ name: "my suite", tags: { timeout: 200 } });

      t.same(spec.scope.tags, { timeout: 200 });
    });
  });

  s.describe("#name", s => {
    s.test("returns scope name", t => {
      let scope = new SpecScope({ names: ["API"] });
      let spec = Spec.test({ name: "#create", scope });

      t.equal(spec.name, "API#create");
    });
  });

  s.describe("#updateScope", s => {
    s.test("returns spec with updated scope", t => {
      let setup = () => {};
      let spec = Spec.suite({ name: "my suite", body: () => {}, callSite: new CallSite() });

      let updated = spec.updateScope(scope => scope.extend(new SpecScope({ setups: [setup] })));

      t.same(updated.scope.names, ["my suite"]);
      t.same(updated.scope.setups, [setup]);
      t.equal(updated.type, spec.type);
      t.equal(updated.body, spec.body);
      t.equal(updated.callSite, spec.callSite);
    });

    s.test("does not modify original spec", t => {
      let spec = Spec.suite({ name: "my suite" });

      spec.updateScope(scope => scope.extend(SpecScope.named("other")));

      t.same(spec.scope.names, ["my suite"]);
    });
  });

  s.describe("#isTest", s => {
    s.test("is true only for tests", t => {
      t.equal(Spec.test({ name: "my test" }).isTest(), true);
      t.equal(Spec.suite({ name: "my suite" }).isTest(), false);
    });
  });

  s.describe("#isSuite", s => {
    s.test("is true only for suites", t => {
      t.equal(Spec.suite({ name: "my suite" }).isSuite(), true);
      t.equal(Spec.test({ name: "my test" }).isSuite(), false);
    });
  });
});
