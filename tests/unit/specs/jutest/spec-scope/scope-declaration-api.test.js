import { fileURLToPath } from "url";
import { jutest } from "jutest-stable";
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

  s.describe("#extendAssertions", s => {
    s.test("declares scope with given matchers", t => {
      let { api, declaredScopes } = createApi();
      let matcher = { name: "isValid", isAsync: false, run: () => {} };

      api.extendAssertions([matcher]);

      t.same(declaredScopes[0].matchers, [matcher]);
    });

    s.test("throws on invalid matchers", t => {
      let { api, declaredScopes } = createApi();

      t.throws(() => api.extendAssertions([null]), /Matcher must be an object/);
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

  s.describe("#assertBeforeTest", s => {
    s.test("declares scope with given before test assertion", t => {
      let { api, declaredScopes } = createApi();
      let assertion = () => {};

      api.assertBeforeTest(assertion);

      t.same(declaredScopes[0].beforeTestAssertions, [assertion]);
    });
  });

  s.describe("#assertAfterTest", s => {
    s.test("declares scope with given after test assertion", t => {
      let { api, declaredScopes } = createApi();
      let assertion = () => {};

      api.assertAfterTest(assertion);

      t.same(declaredScopes[0].afterTestAssertions, [assertion]);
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
      api.extendAssertions([]);
      api.setup(() => {});
      api.teardown(() => {});
      api.assertBeforeTest(() => {});
      api.assertAfterTest(() => {});

      let testFile = fileURLToPath(import.meta.url);
      t.equal(callSites.length, 7);
      t.assert(callSites.every(callSite => callSite.location.file === testFile));
    });

    s.test("works when destructured", t => {
      let { api, declaredScopes } = createApi();
      let { addName } = api;

      addName("my scope");

      t.same(declaredScopes[0].names, ["my scope"]);
    });
  });
});
