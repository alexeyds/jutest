import { fileURLToPath } from "url";
import { jutest } from "jutest";
import { SpecDeclaration, specDeclarationApi } from "#jutest/spec-declaration/index";

function createApi() {
  let declarations = [];
  let api = specDeclarationApi({ onDeclaration: declaration => declarations.push(declaration) });

  return { api, declarations };
}

jutest.describe("specDeclarationApi", s => {
  s.describe("#test", s => {
    s.test("declares test", t => {
      let { api, declarations } = createApi();
      let body = () => {};

      api.test("my test", body);

      t.equal(declarations.length, 1);
      t.assert(declarations[0].isTest());
      t.equal(declarations[0].name, "my test");
      t.equal(declarations[0].body, body);
    });

    s.test("declares test with tags", t => {
      let { api, declarations } = createApi();
      let body = () => {};

      api.test("my test", { timeout: 100 }, body);

      t.same(declarations[0].scope.tags, { timeout: 100 });
      t.equal(declarations[0].body, body);
    });

    s.test("declares test without tags", t => {
      let { api, declarations } = createApi();

      api.test("my test", () => {});

      t.same(declarations[0].scope.tags, {});
    });

    s.test("captures caller location", t => {
      let { api, declarations } = createApi();

      api.test("my test", () => {});

      t.equal(declarations[0].callSite.location.file, fileURLToPath(import.meta.url));
    });

    s.test("returns nothing", t => {
      let { api } = createApi();

      t.equal(api.test("my test", () => {}), undefined);
    });
  });

  s.describe("#describe", s => {
    s.test("declares suite", t => {
      let { api, declarations } = createApi();
      let body = () => {};

      api.describe("my suite", body);

      t.equal(declarations.length, 1);
      t.assert(declarations[0].isSuite());
      t.equal(declarations[0].name, "my suite");
      t.equal(declarations[0].body, body);
    });

    s.test("declares suite with tags", t => {
      let { api, declarations } = createApi();
      let body = () => {};

      api.describe("my suite", { timeout: 100 }, body);

      t.same(declarations[0].scope.tags, { timeout: 100 });
      t.equal(declarations[0].body, body);
    });

    s.test("declares suite without tags", t => {
      let { api, declarations } = createApi();

      api.describe("my suite", () => {});

      t.same(declarations[0].scope.tags, {});
    });

    s.test("captures caller location", t => {
      let { api, declarations } = createApi();

      api.describe("my suite", () => {});

      t.equal(declarations[0].callSite.location.file, fileURLToPath(import.meta.url));
    });

    s.test("returns nothing", t => {
      let { api } = createApi();

      t.equal(api.describe("my suite", () => {}), undefined);
    });
  });

  s.describe("onDeclaration", s => {
    s.test("receives declarations in declaration order", t => {
      let { api, declarations } = createApi();

      api.test("first", () => {});
      api.describe("suite", () => {});
      api.test("second", () => {});

      t.same(declarations.map(declaration => declaration.name), ["first", "suite", "second"]);
      t.assert(declarations.every(declaration => declaration instanceof SpecDeclaration));
    });

    s.test("works when destructured", t => {
      let { api, declarations } = createApi();
      let { test } = api;

      test("my test", () => {});

      t.equal(declarations[0].name, "my test");
    });
  });
});
