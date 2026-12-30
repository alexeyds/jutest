import { jutest } from "jutest-stable";
import { SpecScope } from "#jutest/spec-scope/index";
import { CallSite } from "#utils/call-site";

function createMatcher({ name="isValid", isAsync=false, run=() => ({ passed: true, failure: null }) }={}) {
  return { name, isAsync, run };
}

jutest.describe("SpecScope", s => {
  s.describe("#constructor", s => {
    s.test("defaults to empty fields", t => {
      let scope = new SpecScope();

      t.same(scope.names, []);
      t.same(scope.tags, {});
      t.same(scope.matchers, []);
      t.same(scope.setups, []);
      t.same(scope.teardowns, []);
      t.same(scope.beforeTestAssertions, []);
      t.same(scope.afterTestAssertions, []);
    });

    s.test("assigns given fields", t => {
      let matcher = createMatcher();
      let setup = () => {};
      let teardown = () => {};
      let beforeTestAssertion = () => {};
      let afterTestAssertion = () => {};
      let scope = new SpecScope({
        names: ["my scope"],
        tags: { timeout: 100 },
        matchers: [matcher],
        setups: [setup],
        teardowns: [teardown],
        beforeTestAssertions: [beforeTestAssertion],
        afterTestAssertions: [afterTestAssertion],
      });

      t.same(scope.names, ["my scope"]);
      t.same(scope.tags, { timeout: 100 });
      t.same(scope.matchers, [matcher]);
      t.same(scope.setups, [setup]);
      t.same(scope.teardowns, [teardown]);
      t.same(scope.beforeTestAssertions, [beforeTestAssertion]);
      t.same(scope.afterTestAssertions, [afterTestAssertion]);
    });
  });

  s.describe("::empty", s => {
    s.test("creates new empty scope", t => {
      let scope = SpecScope.empty();

      t.same(scope, new SpecScope());
      t.notEqual(scope, SpecScope.empty());
    });
  });

  s.describe("::named", s => {
    s.test("creates scope with given name and tags", t => {
      let scope = SpecScope.named("my scope", { timeout: 100 });

      t.same(scope.names, ["my scope"]);
      t.same(scope.tags, { timeout: 100 });
    });

    s.test("creates scope without names when name is missing", t => {
      t.same(SpecScope.named(undefined, { timeout: 100 }), new SpecScope({ tags: { timeout: 100 } }));
      t.same(SpecScope.named(""), new SpecScope());
    });

    s.test("defaults to empty tags", t => {
      let scope = SpecScope.named("my scope");

      t.same(scope.tags, {});
    });
  });

  s.describe("::combine", s => {
    s.test("extends scopes in given order", t => {
      let scopes = [SpecScope.named("first"), SpecScope.named("second", { timeout: 100 }), SpecScope.named("third")];

      let combined = SpecScope.combine(scopes);

      t.same(combined.names, ["first", "second", "third"]);
      t.same(combined.tags, { timeout: 100 });
    });

    s.test("returns empty scope when given no scopes", t => {
      let scope = SpecScope.combine([]);
      t.same(scope.names, []);
    });
  });

  s.describe("::validateTags", s => {
    s.test("accepts strings, numbers and booleans", t => {
      t.equal(SpecScope.validateTags({ type: "api", timeout: 100, slow: true }, new CallSite()), undefined);
      t.equal(SpecScope.validateTags({}, new CallSite()), undefined);
    });

    s.test("throws on any other values", t => {
      for (let value of [null, undefined, {}, [], () => {}]) {
        t.throws(() => SpecScope.validateTags({ type: "api", invalid: value }, new CallSite()), /Tag "invalid" must be a string, number or boolean/);
      }
    });

    s.test("throws when timeout is not a number", t => {
      for (let timeout of ["100", true]) {
        t.throws(() => SpecScope.validateTags({ timeout }, new CallSite()), /Tag "timeout" must be a number/);
      }
    });

    s.test("throws when skip is not a boolean", t => {
      for (let skip of ["true", 1]) {
        t.throws(() => SpecScope.validateTags({ skip }, new CallSite()), /Tag "skip" must be a boolean/);
      }
    });

    s.test("throws when tags are not an object", t => {
      for (let tags of [null, undefined, "api", 1, [], new Map(), () => {}]) {
        t.throws(() => SpecScope.validateTags(tags, new CallSite()), /Tags must be an object/);
      }
    });

    s.test("points error to call site", t => {
      let callSite = new CallSite();
      let error;

      try {
        SpecScope.validateTags({ slow: null }, callSite);
      } catch(thrownError) {
        error = thrownError;
      }

      t.equal(error.stack, `TypeError: Tag "slow" must be a string, number or boolean, got null\n${callSite.frames}`);
    });
  });

  s.describe("::validateMatchers", s => {
    s.test("accepts sync and async matchers", t => {
      let matchers = [createMatcher({ name: "isValid" }), createMatcher({ name: "isReady", isAsync: true })];

      t.equal(SpecScope.validateMatchers(matchers, new CallSite()), undefined);
      t.equal(SpecScope.validateMatchers([], new CallSite()), undefined);
    });

    s.test("throws when matchers are not an array", t => {
      for (let matchers of [null, undefined, "isValid", createMatcher(), new Set([createMatcher()])]) {
        t.throws(() => SpecScope.validateMatchers(matchers, new CallSite()), /Matchers must be an array/);
      }
    });

    s.test("throws when any of the matchers is not an object", t => {
      for (let matcher of [null, undefined, "isValid", 1]) {
        t.throws(() => SpecScope.validateMatchers([createMatcher(), matcher], new CallSite()), /Matcher must be an object with a name and a run function/);
      }
    });

    s.test("throws when matcher's name is missing, empty or not a string", t => {
      for (let name of [null, "", 1]) {
        t.throws(() => SpecScope.validateMatchers([createMatcher({ name })], new CallSite()), /Matcher must be an object with a name and a run function/);
      }
    });

    s.test("throws when matcher's run is not a function", t => {
      for (let run of [null, "run"]) {
        t.throws(() => SpecScope.validateMatchers([createMatcher({ run })], new CallSite()), /Matcher must be an object with a name and a run function/);
      }
    });

    s.test("throws when sync matcher has a reserved name", t => {
      for (let name of ["extend", "async"]) {
        t.throws(() => SpecScope.validateMatchers([createMatcher({ name })], new CallSite()), `Matcher can't be named "${name}"`);
      }
    });

    s.test("allows reserved names for async matchers", t => {
      let matchers = [createMatcher({ name: "extend", isAsync: true }), createMatcher({ name: "async", isAsync: true })];

      t.equal(SpecScope.validateMatchers(matchers, new CallSite()), undefined);
    });

    s.test("points error to call site", t => {
      let callSite = new CallSite();
      let error;

      try {
        SpecScope.validateMatchers(null, callSite);
      } catch(thrownError) {
        error = thrownError;
      }

      t.equal(error.stack, `TypeError: Matchers must be an array, got null\n${callSite.frames}`);
    });
  });

  s.describe("#name", s => {
    s.test("joins names with spaces", t => {
      let scope = new SpecScope({ names: ["User", "when admin", "can delete"] });

      t.equal(scope.name, "User when admin can delete");
    });

    s.test("joins names starting with member symbols without spaces", t => {
      let scope = new SpecScope({ names: ["User", "#save", ".create", "::build"] });

      t.equal(scope.name, "User#save.create::build");
    });

    s.test("returns empty string when there are no names", t => {
      t.equal(new SpecScope().name, "");
    });
  });

  s.describe("#extend", s => {
    s.test("appends names, setups and teardowns of other scope", t => {
      let [firstSetup, secondSetup, firstTeardown, secondTeardown] = [() => {}, () => {}, () => {}, () => {}];
      let first = new SpecScope({ names: ["first"], setups: [firstSetup], teardowns: [firstTeardown] });
      let second = new SpecScope({ names: ["second"], setups: [secondSetup], teardowns: [secondTeardown] });

      let extended = first.extend(second);

      t.same(extended.names, ["first", "second"]);
      t.same(extended.setups, [firstSetup, secondSetup]);
      t.same(extended.teardowns, [firstTeardown, secondTeardown]);
    });

    s.test("appends before and after test assertions of other scope", t => {
      let [firstBefore, secondBefore, firstAfter, secondAfter] = [() => {}, () => {}, () => {}, () => {}];
      let first = new SpecScope({ beforeTestAssertions: [firstBefore], afterTestAssertions: [firstAfter] });
      let second = new SpecScope({ beforeTestAssertions: [secondBefore], afterTestAssertions: [secondAfter] });

      let extended = first.extend(second);

      t.same(extended.beforeTestAssertions, [firstBefore, secondBefore]);
      t.same(extended.afterTestAssertions, [firstAfter, secondAfter]);
    });

    s.test("appends matchers of other scope, including the ones with the same name", t => {
      let [firstMatcher, secondMatcher] = [createMatcher({ name: "isValid" }), createMatcher({ name: "isValid" })];
      let first = new SpecScope({ matchers: [firstMatcher] });
      let second = new SpecScope({ matchers: [secondMatcher] });

      let { matchers } = first.extend(second);

      t.equal(matchers.length, 2);
      t.equal(matchers[0], firstMatcher);
      t.equal(matchers[1], secondMatcher);
    });

    s.test("overrides tags with tags of other scope", t => {
      let first = new SpecScope({ tags: { timeout: 100, speed: "slow" } });
      let second = new SpecScope({ tags: { timeout: 200 } });

      t.same(first.extend(second).tags, { timeout: 200, speed: "slow" });
    });

    s.test("keeps skip tag even if other scope disables it", t => {
      let skipped = new SpecScope({ tags: { skip: true } });
      let notSkipped = new SpecScope({ tags: { skip: false, speed: "slow" } });

      t.same(skipped.extend(notSkipped).tags, { skip: true, speed: "slow" });
      t.same(notSkipped.extend(skipped).tags, { skip: true, speed: "slow" });
    });

    s.test("does not modify extended scopes", t => {
      let first = SpecScope.named("first");
      let second = SpecScope.named("second");

      first.extend(second);

      t.same(first.names, ["first"]);
      t.same(second.names, ["second"]);
    });
  });
});
