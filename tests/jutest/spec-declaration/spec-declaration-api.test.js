import { jutest } from "jutest";
import { specDeclarationApi } from "#jutest/spec-declaration/index";
import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";

jutest.describe("specDeclarationApi", s => {
  s.describe("#test", s => {
    s.test("returns created test", t => {
      let body = () => {};
      let test = specDeclarationApi({ onDeclaration: () => {} }).test("my test", body);

      t.assert(test instanceof Test);
      t.equal(test.name, "my test");
      t.equal(test.body, body);
    });

    s.test("passes created test to onDeclaration", t => {
      let receivedSpecs = [];
      let declarationApi = specDeclarationApi({ onDeclaration: spec => receivedSpecs.push(spec) });
      let test = declarationApi.test("my test", () => {});

      t.same(receivedSpecs, [test]);
    });

    s.test("works when destructured", t => {
      let receivedSpecs = [];
      let { test } = specDeclarationApi({ onDeclaration: spec => receivedSpecs.push(spec) });
      let createdTest = test("my test", () => {});

      t.same(receivedSpecs, [createdTest]);
    });
  });

  s.describe("#describe", s => {
    s.test("returns created suite", t => {
      let body = () => {};
      let suite = specDeclarationApi({ onDeclaration: () => {} }).describe("my suite", body);

      t.assert(suite instanceof TestSuite);
      t.equal(suite.name, "my suite");
      t.equal(suite.body, body);
    });

    s.test("passes created suite to onDeclaration", t => {
      let receivedSpecs = [];
      let declarationApi = specDeclarationApi({ onDeclaration: spec => receivedSpecs.push(spec) });
      let suite = declarationApi.describe("my suite", () => {});

      t.same(receivedSpecs, [suite]);
    });
  });

  s.describe("onDeclaration", s => {
    s.test("receives specs in declaration order", t => {
      let receivedSpecs = [];
      let declarationApi = specDeclarationApi({ onDeclaration: spec => receivedSpecs.push(spec) });
      let firstTest = declarationApi.test("first", () => {});
      let suite = declarationApi.describe("suite", () => {});
      let secondTest = declarationApi.test("second", () => {});

      t.same(receivedSpecs, [firstTest, suite, secondTest]);
    });
  });
});
