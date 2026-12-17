import { jutest } from "jutest";
import { SuiteBuilder } from "#jutest/suite-builder/index";
import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";

jutest.describe("SuiteBuilder", s => {
  s.describe("#test", s => {
    s.test("returns created test", t => {
      let body = () => {};
      let test = new SuiteBuilder().test("my test", body);

      t.assert(test instanceof Test);
      t.equal(test.name, "my test");
      t.equal(test.body, body);
    });
  });

  s.describe("#describe", s => {
    s.test("returns created suite", t => {
      let body = () => {};
      let suite = new SuiteBuilder().describe("my suite", body);

      t.assert(suite instanceof TestSuite);
      t.equal(suite.name, "my suite");
      t.equal(suite.body, body);
    });
  });

  s.describe("::build", s => {
    s.test("returns specs in definition order", t => {
      let builder = new SuiteBuilder();
      let firstTest = builder.test("first", () => {});
      let suite = builder.describe("suite", () => {});
      let secondTest = builder.test("second", () => {});

      let { specs } = SuiteBuilder.build(builder);

      t.same(specs, [firstTest, suite, secondTest]);
    });

    s.test("prevents adding specs after building", t => {
      let builder = new SuiteBuilder();
      SuiteBuilder.build(builder);

      t.throws(() => builder.test("late test", () => {}), /already been built/);
      t.throws(() => builder.describe("late suite", () => {}), /already been built/);
    });
  });
});
