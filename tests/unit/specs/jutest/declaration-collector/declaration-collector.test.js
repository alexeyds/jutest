import { jutest } from "jutest-stable";
import { DeclarationCollector } from "#jutest/declaration-collector/index";
import { Spec } from "#jutest/spec/index";
import { SpecScope } from "#jutest/spec-scope/index";
import { CallSite } from "#utils/call-site";

function createCollector() {
  return new DeclarationCollector({ closedMessage: "collector is closed" });
}

function createSpec(name) {
  return Spec.test({ name, body: () => {}, callSite: new CallSite() });
}

function addNamedScope(collector, name) {
  collector.addScope(SpecScope.named(name), new CallSite());
}

function catchError(fn) {
  try {
    fn();
  } catch(error) {
    return error;
  }
}

jutest.describe("DeclarationCollector", s => {
  s.describe("#collect", s => {
    s.test("returns empty result when nothing is declared", async t => {
      let { specs, scope } = await createCollector().collect(() => {});

      t.same(specs, []);
      t.same(scope, SpecScope.empty());
    });

    s.test("returns specs in declaration order", async t => {
      let collector = createCollector();
      let [first, second] = [createSpec("first"), createSpec("second")];

      let { specs } = await collector.collect(() => {
        collector.addSpec(first);
        collector.addSpec(second);
      });

      t.equal(specs.length, 2);
      t.equal(specs[0], first);
      t.equal(specs[1], second);
    });

    s.test("combines scopes in declaration order", async t => {
      let collector = createCollector();

      let { scope } = await collector.collect(() => {
        addNamedScope(collector, "first");
        addNamedScope(collector, "second");
      });

      t.same(scope.names, ["first", "second"]);
    });

    s.test("stays open until async function finishes", async t => {
      let collector = createCollector();

      let { specs } = await collector.collect(async () => {
        await Promise.resolve();
        collector.addSpec(createSpec("my test"));
      });

      t.equal(specs.length, 1);
    });

    s.test("starts empty each time", async t => {
      let collector = createCollector();

      await collector.collect(() => {
        collector.addSpec(createSpec("first"));
        addNamedScope(collector, "first");
      });
      let { specs, scope } = await collector.collect(() => collector.addSpec(createSpec("second")));

      t.same(specs.map(spec => spec.name), ["second"]);
      t.same(scope.names, []);
    });

    s.test("rethrows errors and closes", async t => {
      let collector = createCollector();

      await t.async.rejects(collector.collect(() => { throw new Error("oops"); }), /oops/);

      t.throws(() => collector.addSpec(createSpec("late test")), /collector is closed/);
    });

    s.test("rejects when already collecting", async t => {
      let collector = createCollector();

      await collector.collect(async () => {
        await t.async.rejects(collector.collect(() => {}), /already being collected/);
      });
    });
  });

  s.describe("#collectSync", s => {
    s.test("returns collected specs and scope", t => {
      let collector = createCollector();

      let { specs, scope } = collector.collectSync(() => {
        collector.addSpec(createSpec("my test"));
        addNamedScope(collector, "my scope");
      });

      t.same(specs.map(spec => spec.name), ["my test"]);
      t.same(scope.names, ["my scope"]);
    });

    s.test("rethrows errors and closes", t => {
      let collector = createCollector();

      t.throws(() => collector.collectSync(() => { throw new Error("oops"); }), /oops/);
      t.throws(() => collector.addSpec(createSpec("late test")), /collector is closed/);
    });
  });

  s.describe("#addSpec", s => {
    s.test("throws error pointing to call site when closed", t => {
      let spec = createSpec("late test");
      let error = catchError(() => createCollector().addSpec(spec));

      t.equal(error.message, "collector is closed");
      t.equal(error.stack, `Error: collector is closed\n${spec.callSite.frames}`);
    });
  });

  s.describe("#addScope", s => {
    s.test("throws error pointing to call site when closed", t => {
      let callSite = new CallSite();
      let error = catchError(() => createCollector().addScope(SpecScope.named("late scope"), callSite));

      t.equal(error.message, "collector is closed");
      t.equal(error.stack, `Error: collector is closed\n${callSite.frames}`);
    });
  });
});
