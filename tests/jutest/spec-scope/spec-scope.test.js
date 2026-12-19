import { jutest } from "jutest";
import { SpecScope } from "#jutest/spec-scope/index";

jutest.describe("SpecScope", s => {
  s.describe("#constructor", s => {
    s.test("defaults to empty fields", t => {
      let scope = new SpecScope();

      t.same(scope.names, []);
      t.same(scope.tags, {});
      t.same(scope.setups, []);
      t.same(scope.teardowns, []);
    });

    s.test("assigns given fields", t => {
      let setup = () => {};
      let teardown = () => {};
      let scope = new SpecScope({ names: ["my scope"], tags: { timeout: 100 }, setups: [setup], teardowns: [teardown] });

      t.same(scope.names, ["my scope"]);
      t.same(scope.tags, { timeout: 100 });
      t.same(scope.setups, [setup]);
      t.same(scope.teardowns, [teardown]);
    });
  });

  s.describe("::empty", s => {
    s.test("creates new empty scope", t => {
      let scope = SpecScope.empty();

      t.same(scope, new SpecScope());
      t.notEqual(scope, SpecScope.empty());
    });
  });

  s.describe("::named", s => {
    s.test("creates scope with given name and tags", t => {
      let scope = SpecScope.named("my scope", { timeout: 100 });

      t.same(scope.names, ["my scope"]);
      t.same(scope.tags, { timeout: 100 });
    });

    s.test("defaults to empty tags", t => {
      let scope = SpecScope.named("my scope");

      t.same(scope.tags, {});
    });
  });

  s.describe("::combine", s => {
    s.test("extends scopes in given order", t => {
      let scopes = [SpecScope.named("first"), SpecScope.named("second", { timeout: 100 }), SpecScope.named("third")];

      let combined = SpecScope.combine(scopes);

      t.same(combined.names, ["first", "second", "third"]);
      t.same(combined.tags, { timeout: 100 });
    });

    s.test("returns empty scope when given no scopes", t => {
      let scope = SpecScope.combine([]);
      t.same(scope.names, []);
    });
  });

  s.describe("#name", s => {
    s.test("joins names with spaces", t => {
      let scope = new SpecScope({ names: ["User", "when admin", "can delete"] });

      t.equal(scope.name, "User when admin can delete");
    });

    s.test("joins names starting with member symbols without spaces", t => {
      let scope = new SpecScope({ names: ["User", "#save", ".create", "::build"] });

      t.equal(scope.name, "User#save.create::build");
    });

    s.test("returns empty string when there are no names", t => {
      t.equal(new SpecScope().name, "");
    });
  });

  s.describe("#extend", s => {
    s.test("appends names, setups and teardowns of other scope", t => {
      let [firstSetup, secondSetup, firstTeardown, secondTeardown] = [() => {}, () => {}, () => {}, () => {}];
      let first = new SpecScope({ names: ["first"], setups: [firstSetup], teardowns: [firstTeardown] });
      let second = new SpecScope({ names: ["second"], setups: [secondSetup], teardowns: [secondTeardown] });

      let extended = first.extend(second);

      t.same(extended.names, ["first", "second"]);
      t.same(extended.setups, [firstSetup, secondSetup]);
      t.same(extended.teardowns, [firstTeardown, secondTeardown]);
    });

    s.test("overrides tags with tags of other scope", t => {
      let first = new SpecScope({ tags: { timeout: 100, slow: true } });
      let second = new SpecScope({ tags: { timeout: 200 } });

      t.same(first.extend(second).tags, { timeout: 200, slow: true });
    });

    s.test("does not modify extended scopes", t => {
      let first = SpecScope.named("first");
      let second = SpecScope.named("second");

      first.extend(second);

      t.same(first.names, ["first"]);
      t.same(second.names, ["second"]);
    });
  });
});
