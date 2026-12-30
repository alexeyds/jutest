import { jutest } from "jutest-stable";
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

  s.describe("#configureNewInstance", s => {
    s.test("applies configured scope before the spec's own scope", async t => {
      let instance = Jutest.create();
      let setup = () => {};
      let teardown = () => {};
      let matcher = { name: "isValid", isAsync: false, run: () => {} };

      let configuredInstance = instance.configureNewInstance(s => {
        s.addName("[API]");
        s.addTags({ api: true, timeout: 100 });
        s.extendAssertions([matcher]);
        s.setup(setup);
        s.teardown(teardown);
      });

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        configuredInstance.test("my test", { timeout: 200 }, () => {});
        configuredInstance("my suite", () => {});
      });

      t.same(specs.map(spec => spec.name), ["[API] my test", "[API] my suite"]);
      t.same(specs[0].scope.tags, { api: true, timeout: 200 });
      t.same(specs[1].scope.tags, { api: true, timeout: 100 });

      for (let { scope } of specs) {
        t.same(scope.matchers, [matcher]);
        t.equal(scope.setups.length, 1);
        t.equal(scope.setups[0], setup);
        t.equal(scope.teardowns.length, 1);
        t.equal(scope.teardowns[0], teardown);
      }
    });

    s.test("shares declaration collector with the original instance", t => {
      let instance = Jutest.create();
      let configuredInstance = instance.configureNewInstance(() => {});

      t.assert(configuredInstance !== instance);
      t.equal(Jutest.declarationCollector(configuredInstance), Jutest.declarationCollector(instance));
    });

    s.test("doesn't modify the original instance", async t => {
      let instance = Jutest.create();
      instance.configureNewInstance(s => s.addName("[API]"));

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        instance.test("my test", () => {});
      });

      t.equal(specs[0].name, "my test");
    });

    s.test("inherits configuration when chained", async t => {
      let instance = Jutest.create();
      let apiInstance = instance.configureNewInstance(s => {
        s.addName("[API]");
        s.addTags({ api: true });
      });
      let extraApiInstance = apiInstance.configureNewInstance(s => {
        s.addName("[EXTRA]");
        s.addTags({ extra: true });
      });

      let { specs } = await Jutest.declarationCollector(instance).collect(() => {
        extraApiInstance.test("my test", () => {});
        apiInstance.test("my test", () => {});
      });

      t.same(specs.map(spec => spec.name), ["[API] [EXTRA] my test", "[API] my test"]);
      t.same(specs[0].scope.tags, { api: true, extra: true });
      t.same(specs[1].scope.tags, { api: true });
    });

    s.test("prevents configuration outside of the configuration function", t => {
      let configuration;
      Jutest.create().configureNewInstance(s => { configuration = s; });

      t.throws(() => configuration.addName("[API]"), /can only be configured inside/);
      t.throws(() => configuration.setup(() => {}), /can only be configured inside/);
    });
  });
});
