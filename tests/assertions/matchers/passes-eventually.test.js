import sinon from "sinon";
import { jutest } from "jutest-stable";
import { passesEventually } from "#assertions/matchers/passes-eventually";
import { AssertionArgumentError, AssertionFailure } from "#assertions/failures/index";

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

jutest.describe("passesEventually", s => {
  s.test("passes after the first successful call", async t => {
    let func = sinon.spy();
    let result = await passesEventually.run(func);

    t.same(result, { passed: true, failure: null });
    t.equal(func.callCount, 1);
  });

  s.test("calls function again until it stops throwing", async t => {
    let func = sinon.stub();
    func.onCall(0).throws(new Error("oops"));
    func.onCall(1).rejects(new Error("oops"));
    func.onCall(2).resolves();

    let result = await passesEventually.run(func);

    t.equal(result.passed, true);
    t.equal(func.callCount, 3);
  });

  s.test("returns timeout failure with the last error", async t => {
    let errors = [];
    let { passed, failure } = await passesEventually.run(() => {
      errors.push(new Error("oops"));
      throw errors.at(-1);
    }, { timeout: 20 });

    t.equal(passed, false);
    t.assert(errors.length > 1);
    t.equal(failure.kind, AssertionFailure.Kinds.Timeout);
    t.equal(failure.operator, 'passesEventually');
    t.equal(failure.timeout, 20);
    t.equal(failure.lastError, errors.at(-1));
  });

  s.test("fails when function throws falsy values", async t => {
    let { passed, failure } = await passesEventually.run(() => { throw null; }, { timeout: 0 });

    t.equal(passed, false);
    t.equal(failure.lastError, null);
  });

  s.test("fails when function never settles", async t => {
    let { passed, failure } = await passesEventually.run(() => new Promise(() => {}), { timeout: 10 });

    t.equal(passed, false);
    t.equal(failure.lastError, undefined);
  });

  s.test("waits for the current call before starting the next one", async t => {
    let runningCalls = 0;
    let maxRunningCalls = 0;

    await passesEventually.run(async () => {
      runningCalls += 1;
      maxRunningCalls = Math.max(maxRunningCalls, runningCalls);
      await wait(5);
      runningCalls -= 1;
      throw new Error("oops");
    }, { timeout: 30 });

    t.equal(maxRunningCalls, 1);
  });

  s.test("waits for the given interval between calls", async t => {
    let func = sinon.stub().throws(new Error("oops"));

    await passesEventually.run(func, { timeout: 20, interval: 100 });

    t.equal(func.callCount, 1);
  });

  s.test("stops calling function after timeout", async t => {
    let func = sinon.stub().throws(new Error("oops"));

    await passesEventually.run(func, { timeout: 10 });
    let { callCount } = func;
    await wait(20);

    t.equal(func.callCount, callCount);
  });

  s.test("works with fake timers", async t => {
    let clock = sinon.useFakeTimers();

    try {
      let result = await passesEventually.run(() => { throw new Error("oops"); }, { timeout: 10 });
      t.equal(result.passed, false);
    } finally {
      clock.restore();
    }
  });

  s.test("rejects when not given a function", async t => {
    await t.async.rejects(passesEventually.run(Promise.resolve()), AssertionArgumentError);
    await t.async.rejects(passesEventually.run(), /Expected a function to call, got undefined/);
  });
});
