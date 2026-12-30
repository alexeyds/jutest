import sinon from "sinon";
import { setImmediate } from "timers/promises";
import { jutest } from "jutest-stable";
import { CompositeReporter } from "#reporters/composite-reporter";

function reporterWithHooks(hooks) {
  return class TestReporter {
    constructor() {
      Object.assign(this, hooks);
    }
  };
}

function buildCompositeReporter(reportersHooks, options) {
  return new CompositeReporter({}, { reporters: reportersHooks.map(reporterWithHooks), ...options });
}

function failingHook(error=new Error("oops")) {
  return () => { throw error; };
}

jutest.describe("CompositeReporter", s => {
  s.describe("constructor", s => {
    s.test("builds reporters with context and empty options", t => {
      let context = { rootDir: '/project' };
      let ReporterClass = sinon.spy(class {});

      new CompositeReporter(context, { reporters: [ReporterClass] });

      t.equal(ReporterClass.callCount, 1);
      t.equal(ReporterClass.args[0][0], context);
      t.same(ReporterClass.args[0][1], {});
    });

    s.test("builds reporters with their own options", t => {
      let context = { rootDir: '/project' };
      let ReporterClass = sinon.spy(class {});

      new CompositeReporter(context, { reporters: [[ReporterClass, { showSkipped: false }]] });

      t.equal(ReporterClass.args[0][0], context);
      t.same(ReporterClass.args[0][1], { showSkipped: false });
    });

    s.test("throws if reporter can't be built", t => {
      class BrokenReporter {
        constructor() {
          throw new Error("invalid options");
        }
      }

      t.throws(() => new CompositeReporter({}, { reporters: [BrokenReporter] }), "invalid options");
    });
  });

  s.describe("hooks", s => {
    s.test("forwards every hook with its arguments", async t => {
      let hookArguments = {
        onRunStart: ['runManifest'],
        onTestPlanUpdate: ['testTree'],
        onTestNodeStart: ['node', 'testTree'],
        onTestNodeEnd: ['nodeResult', 'testTree'],
        onError: ['runtimeError'],
        onRunEnd: ['runResult'],
      };

      for (let [hookName, args] of Object.entries(hookArguments)) {
        let hook = sinon.spy();
        await buildCompositeReporter([{ [hookName]: hook }])[hookName](...args);

        t.same(hook.args, [args]);
      }
    });

    s.test("calls hooks on their reporter", async t => {
      let onRunEnd = sinon.spy();
      let ReporterClass = reporterWithHooks({ onRunEnd });

      await new CompositeReporter({}, { reporters: [ReporterClass] }).onRunEnd();

      t.equal(onRunEnd.thisValues[0] instanceof ReporterClass, true);
    });

    s.test("skips reporters that do not implement the hook", async t => {
      let onReporterError = sinon.spy();
      let onRunEnd = sinon.spy();
      await buildCompositeReporter([{}, { onRunEnd }], { onReporterError }).onRunEnd();

      t.equal(onRunEnd.callCount, 1);
      t.equal(onReporterError.callCount, 0);
    });

    s.test("waits for each reporter before calling the next one", async t => {
      let calls = [];
      let slowHooks = {
        async onRunEnd() {
          await setImmediate();
          calls.push('slow');
        },
      };
      let fastHooks = { onRunEnd: () => { calls.push('fast'); } };

      await buildCompositeReporter([slowHooks, fastHooks]).onRunEnd();

      t.same(calls, ['slow', 'fast']);
    });

    s.test("waits for previous hooks before calling the next one", async t => {
      let calls = [];
      let compositeReporter = buildCompositeReporter([{
        async onRunStart() {
          await setImmediate();
          calls.push('onRunStart');
        },
        onRunEnd: () => { calls.push('onRunEnd'); },
      }]);

      compositeReporter.onRunStart();
      await compositeReporter.onRunEnd();

      t.same(calls, ['onRunStart', 'onRunEnd']);
    });
  });

  s.describe("failing reporters", s => {
    s.test("reports errors thrown by hooks", async t => {
      let error = new Error("oops");
      let onReporterError = sinon.spy();
      let ReporterClass = reporterWithHooks({ onRunStart: failingHook(error) });

      await new CompositeReporter({}, { reporters: [ReporterClass], onReporterError }).onRunStart();

      let [details] = onReporterError.args[0];
      t.equal(onReporterError.callCount, 1);
      t.equal(details.reporter instanceof ReporterClass, true);
      t.equal(details.hookName, 'onRunStart');
      t.equal(details.error, error);
    });

    s.test("reports rejections of async hooks", async t => {
      let error = new Error("oops");
      let onReporterError = sinon.spy();

      await buildCompositeReporter([{ onRunStart: () => Promise.reject(error) }], { onReporterError }).onRunStart();

      t.equal(onReporterError.args[0][0].error, error);
    });

    s.test("writes errors to context output by default", async t => {
      let output = { write: sinon.spy() };
      let reporters = [reporterWithHooks({ onRunStart: failingHook() })];

      await new CompositeReporter({ output }, { reporters }).onRunStart();

      let [text] = output.write.args[0];
      t.equal(output.write.callCount, 1);
      t.match(text, /TestReporter failed in onRunStart and was disabled: Error: oops/);
    });

    s.test("keeps calling other reporters", async t => {
      let onRunStart = sinon.spy();
      let compositeReporter = buildCompositeReporter([{ onRunStart: failingHook() }, { onRunStart }], { onReporterError: () => {} });

      await compositeReporter.onRunStart();

      t.equal(onRunStart.callCount, 1);
    });

    s.test("disables failed reporter for the rest of the run", async t => {
      let onReporterError = sinon.spy();
      let onRunEnd = sinon.spy();
      let compositeReporter = buildCompositeReporter([{ onRunStart: failingHook(), onRunEnd }], { onReporterError });

      await compositeReporter.onRunStart();
      await compositeReporter.onRunEnd();

      t.equal(onRunEnd.callCount, 0);
      t.equal(onReporterError.callCount, 1);
    });
  });
});
