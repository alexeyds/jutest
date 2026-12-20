import { fileURLToPath } from "url";
import { jutest } from "jutest";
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
