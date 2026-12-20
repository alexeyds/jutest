import { fileURLToPath } from "url";
import { jutest } from "jutest";
import { SpecScope, scopeDeclarationApi } from "#jutest/spec-scope/index";

function createApi() {
  let declaredScopes = [];
  let callSites = [];
  let api = scopeDeclarationApi({
    onScope: (scope, callSite) => {
      declaredScopes.push(scope);
      callSites.push(callSite);
    },
  });

  return { api, declaredScopes, callSites };
}

jutest.describe("scopeDeclarationApi", s => {
  s.describe("#addName", s => {
    s.test("declares scope with given name", t => {
      let { api, declaredScopes } = createApi();

      api.addName("my scope");

      t.equal(declaredScopes.length, 1);
      t.assert(declaredScopes[0] instanceof SpecScope);
      t.same(declaredScopes[0].names, ["my scope"]);
    });
  });

  s.describe("#addTags", s => {
    s.test("declares scope with given tags", t => {
      let { api, declaredScopes } = createApi();

      api.addTags({ timeout: 100 });

      t.same(declaredScopes[0].tags, { timeout: 100 });
    });

    s.test("throws on invalid tags", t => {
      let { api, declaredScopes } = createApi();

      t.throws(() => api.addTags({ slow: null }), /Tag "slow" must be/);
      t.equal(declaredScopes.length, 0);
    });
  });

  s.describe("#setup", s => {
    s.test("declares scope with given setup", t => {
      let { api, declaredScopes } = createApi();
      let setup = () => {};

      api.setup(setup);

      t.same(declaredScopes[0].setups, [setup]);
    });
  });

  s.describe("#teardown", s => {
    s.test("declares scope with given teardown", t => {
      let { api, declaredScopes } = createApi();
      let teardown = () => {};

      api.teardown(teardown);

      t.same(declaredScopes[0].teardowns, [teardown]);
    });
  });

  s.describe("onScope", s => {
    s.test("receives scopes in declaration order", t => {
      let { api, declaredScopes } = createApi();

      api.addName("first");
      api.addTags({ timeout: 100 });
      api.addName("second");

      t.same(SpecScope.combine(declaredScopes).names, ["first", "second"]);
      t.same(SpecScope.combine(declaredScopes).tags, { timeout: 100 });
    });

    s.test("receives caller location of each function", t => {
      let { api, callSites } = createApi();

      api.addName("my scope");
      api.addTags({ timeout: 100 });
      api.setup(() => {});
      api.teardown(() => {});

      let testFile = fileURLToPath(import.meta.url);
      t.same(callSites.map(callSite => callSite.location.file), [testFile, testFile, testFile, testFile]);
    });

    s.test("works when destructured", t => {
      let { api, declaredScopes } = createApi();
      let { addName } = api;

      addName("my scope");

      t.same(declaredScopes[0].names, ["my scope"]);
    });
  });
});
