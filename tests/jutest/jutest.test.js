import { jutest } from "jutest";
import { Jutest } from "#jutest/index";

jutest.describe("Jutest", s => {
  s.test("adds declared specs to its declaration collector", async t => {
    let instance = new Jutest();

    let { specs } = await instance.declarationCollector.collect(() => {
      instance.test("my test", () => {});
      instance.describe("my suite", () => {});
    });

    t.same(specs.map(spec => spec.name), ["my test", "my suite"]);
    t.assert(specs[0].isTest());
    t.assert(specs[1].isSuite());
  });

  s.test("prevents declarations when no file is being loaded", t => {
    let instance = new Jutest();

    t.throws(() => instance.test("my test", () => {}), /while their test file is being loaded/);
    t.throws(() => instance.describe("my suite", () => {}), /while their test file is being loaded/);
  });
});
