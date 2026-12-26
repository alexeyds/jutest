import { fileURLToPath } from "url";
import { jutest } from "jutest-stable";
import { Spec, specDeclarationApi } from "#jutest/spec/index";

function createApi() {
  let specs = [];
  let api = specDeclarationApi({ onSpec: spec => specs.push(spec) });

  return { api, specs };
}

jutest.describe("specDeclarationApi", s => {
  s.describe("#test", s => {
    s.test("declares test", t => {
      let { api, specs } = createApi();
      let body = () => {};

      api.test("my test", body);

      t.equal(specs.length, 1);
      t.assert(specs[0].isTest());
      t.equal(specs[0].name, "my test");
      t.equal(specs[0].body, body);
    });

    s.test("declares test with tags", t => {
      let { api, specs } = createApi();
      let body = () => {};

      api.test("my test", { timeout: 100 }, body);

      t.same(specs[0].scope.tags, { timeout: 100 });
      t.equal(specs[0].body, body);
    });

    s.test("throws on invalid tags", t => {
      let { api, specs } = createApi();

      t.throws(() => api.test("my test", { slow: null }, () => {}), /Tag "slow" must be/);
      t.equal(specs.length, 0);
    });

    s.test("declares test without tags", t => {
      let { api, specs } = createApi();

      api.test("my test", () => {});

      t.same(specs[0].scope.tags, {});
    });

    s.test("captures caller location", t => {
      let { api, specs } = createApi();

      api.test("my test", () => {});

      t.equal(specs[0].callSite.location.file, fileURLToPath(import.meta.url));
    });

    s.test("returns nothing", t => {
      let { api } = createApi();

      t.equal(api.test("my test", () => {}), undefined);
    });
  });

  s.describe("#describe", s => {
    s.test("declares suite", t => {
      let { api, specs } = createApi();
      let body = () => {};

      api.describe("my suite", body);

      t.equal(specs.length, 1);
      t.assert(specs[0].isSuite());
      t.equal(specs[0].name, "my suite");
      t.equal(specs[0].body, body);
    });

    s.test("declares suite with tags", t => {
      let { api, specs } = createApi();
      let body = () => {};

      api.describe("my suite", { timeout: 100 }, body);

      t.same(specs[0].scope.tags, { timeout: 100 });
      t.equal(specs[0].body, body);
    });

    s.test("throws on invalid tags", t => {
      let { api, specs } = createApi();

      t.throws(() => api.describe("my suite", { slow: null }, () => {}), /Tag "slow" must be/);
      t.equal(specs.length, 0);
    });

    s.test("declares suite without tags", t => {
      let { api, specs } = createApi();

      api.describe("my suite", () => {});

      t.same(specs[0].scope.tags, {});
    });

    s.test("captures caller location", t => {
      let { api, specs } = createApi();

      api.describe("my suite", () => {});

      t.equal(specs[0].callSite.location.file, fileURLToPath(import.meta.url));
    });

    s.test("returns nothing", t => {
      let { api } = createApi();

      t.equal(api.describe("my suite", () => {}), undefined);
    });
  });

  s.describe("arguments", s => {
    s.test("can be omitted in any combination", t => {
      let { api, specs } = createApi();
      let body = () => {};
      let tags = { timeout: 100 };
      let cases = [
        { args: [], expected: { names: [], tags: {}, body: null } },
        { args: [body], expected: { names: [], tags: {}, body } },
        { args: [tags], expected: { names: [], tags, body: null } },
        { args: [tags, body], expected: { names: [], tags, body } },
        { args: ["my suite"], expected: { names: ["my suite"], tags: {}, body: null } },
        { args: ["my suite", body], expected: { names: ["my suite"], tags: {}, body } },
        { args: ["my suite", tags], expected: { names: ["my suite"], tags, body: null } },
        { args: ["my suite", tags, body], expected: { names: ["my suite"], tags, body } },
      ];

      for (let { args, expected } of cases) {
        api.describe(...args);
        let { scope, body: specBody } = specs.pop();

        t.same(scope.names, expected.names);
        t.same(scope.tags, expected.tags);
        t.equal(specBody, expected.body);
      }
    });

    s.test("declare unnamed test without name and body", t => {
      let { api, specs } = createApi();

      api.test();

      t.equal(specs[0].name, "(unnamed)");
      t.equal(specs[0].body, null);
      t.same(specs[0].scope.tags, {});
    });

    s.test("throw when body is not a function", t => {
      let { api, specs } = createApi();

      t.throws(() => api.test("my test", {}, "body"), /Body must be a function, got string/);
      t.throws(() => api.describe("my suite", {}, {}), /Body must be a function, got Object/);
      t.equal(specs.length, 0);
    });
  });

  s.describe("preset tag methods", s => {
    s.test("declare specs of the same type with their tag", t => {
      let { api, specs } = createApi();
      let body = () => {};
      let methods = [
        { declare: api.xtest, type: Spec.Types.test, tags: { skip: true } },
        { declare: api.test.skip, type: Spec.Types.test, tags: { skip: true } },
        { declare: api.xdescribe, type: Spec.Types.suite, tags: { skip: true } },
        { declare: api.describe.skip, type: Spec.Types.suite, tags: { skip: true } },
      ];

      for (let { declare, type, tags } of methods) {
        declare("my spec", body);
        let spec = specs.pop();

        t.equal(spec.type, type);
        t.equal(spec.name, "my spec");
        t.equal(spec.body, body);
        t.same(spec.scope.tags, tags);
      }
    });

    s.test("keep other tags and override their own", t => {
      let { api, specs } = createApi();

      api.test.skip("my test", { timeout: 100, skip: false }, () => {});

      t.same(specs[0].scope.tags, { timeout: 100, skip: true });
    });

    s.test("throw on invalid tags", t => {
      let { api, specs } = createApi();

      t.throws(() => api.test.skip("my test", null, () => {}), /Tags must be an object/);
      t.throws(() => api.test.skip("my test", { skip: "yes" }, () => {}), /Tag "skip" must be a boolean/);
      t.equal(specs.length, 0);
    });

    s.test("capture caller location", t => {
      let { api, specs } = createApi();

      function callerFunction() {
        api.test.skip("my test", () => {});
      }

      callerFunction();

      t.match(specs[0].callSite.frames, /^\s+at callerFunction /);
    });
  });

  s.describe("onSpec", s => {
    s.test("receives specs in declaration order", t => {
      let { api, specs } = createApi();

      api.test("first", () => {});
      api.describe("suite", () => {});
      api.test("second", () => {});

      t.same(specs.map(spec => spec.name), ["first", "suite", "second"]);
      t.assert(specs.every(spec => spec instanceof Spec));
    });

    s.test("works when destructured", t => {
      let { api, specs } = createApi();
      let { test } = api;

      test("my test", () => {});

      t.equal(specs[0].name, "my test");
    });
  });
});
