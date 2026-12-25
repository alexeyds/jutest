import { jutest } from "jutest";
import { Jutest } from "#jutest/index";

jutest.describe("Jutest", s => {
  s.describe(".create", s => {
    s.test("adds declared specs to the instance's declaration collector", async t => {
      let instance = Jutest.create();

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        instance.test("my test", () => {});
        instance.describe("my suite", () => {});
      });

      t.same(specs.map(spec => spec.name), ["my test", "my suite"]);
      t.assert(specs[0].isTest());
      t.assert(specs[1].isSuite());
    });

    s.test("declares a suite when the instance is called directly", async t => {
      let instance = Jutest.create();
      let body = () => {};

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        instance("my suite", { myTag: true }, body);
      });

      t.equal(specs.length, 1);
      t.equal(specs[0].name, "my suite");
      t.equal(specs[0].body, body);
      t.equal(specs[0].scope.tags.myTag, true);
      t.assert(specs[0].isSuite());
    });

    s.test("declares a skipped suite through the instance's skip", async t => {
      let instance = Jutest.create();

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        instance.skip("my suite", () => {});
      });

      t.assert(specs[0].isSuite());
      t.equal(specs[0].scope.tags.skip, true);
    });

    s.test("prevents declarations when no file is being loaded", t => {
      let instance = Jutest.create();

      t.throws(() => instance("my suite", () => {}), /while their test file is being loaded/);
      t.throws(() => instance.test("my test", () => {}), /while their test file is being loaded/);
      t.throws(() => instance.describe("my suite", () => {}), /while their test file is being loaded/);
    });

    s.test("doesn't expose the declaration collector on the instance", t => {
      let instance = Jutest.create();

      t.equal(instance.declarationCollector, undefined);
    });
  });

  s.describe(".declarationCollector", s => {
    s.test("returns a separate collector for each instance", t => {
      let collector = Jutest.declarationCollector(Jutest.create());
      let otherCollector = Jutest.declarationCollector(Jutest.create());

      t.assert(collector);
      t.assert(otherCollector);
      t.assert(collector !== otherCollector);
    });
  });
});
