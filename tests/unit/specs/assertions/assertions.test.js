import sinon from "sinon";
import { jutest } from "jutest-stable";
import { Assertions } from "#assertions/index";
import { AssertionFailedError, AssertionFailure, AssertionArgumentError } from "#assertions/failures/index";

let failure = AssertionFailure.comparison({ operator: 'test', actual: 1, expected: 2 });

function createMatcher({ name, isAsync=false, run }={}) {
  run ||= () => ({ passed: true, failure: null });
  return {
    name,
    isAsync,
    run,
  };
}

jutest.describe("Assertions", s => {
  s.describe("constructor", s => {
    s.test("defines default assertions", t => {
      let assertions = new Assertions();

      t.equal(typeof assertions.assert, 'function');
      t.equal(typeof assertions.refute, 'function');
      t.equal(typeof assertions.equal, 'function');
      t.equal(typeof assertions.notEqual, 'function');
      t.equal(typeof assertions.same, 'function');
      t.equal(typeof assertions.notSame, 'function');
      t.equal(typeof assertions.includes, 'function');
      t.equal(typeof assertions.excludes, 'function');
      t.equal(typeof assertions.match, 'function');
      t.equal(typeof assertions.doesNotMatch, 'function');
      t.equal(typeof assertions.throws, 'function');
      t.equal(typeof assertions.fail, 'function');
      t.equal(typeof assertions.async.rejects, 'function');
      t.equal(typeof assertions.async.passesEventually, 'function');
    });

    s.test("defines sync assertions on instance", t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid' })]);

      t.equal(typeof assertions.isValid, 'function');
      t.equal(assertions.isValid.name, 'isValid');
    });

    s.test("defines async assertions on async namespace", t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true })]);

      t.equal(typeof assertions.async.isValid, 'function');
      t.equal(assertions.async.isValid.name, 'isValid');
      t.equal(Object.hasOwn(assertions, 'isValid'), false);
    });
  });

  s.describe("#extend", s => {
    s.test("returns new assertions with added matchers", t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid' })]);
      let extended = assertions.extend([createMatcher({ name: 'isReady' })]);

      t.equal(typeof extended.isValid, 'function');
      t.equal(typeof extended.isReady, 'function');
      t.equal(assertions.isReady, undefined);
    });

    s.test("replaces assertions with the same name", t => {
      let run = sinon.stub().returns({ passed: true, failure: null });
      let extended = new Assertions().extend([createMatcher({ name: 'equal', run })]);

      extended.equal(1, 2);

      t.assert(run.calledOnceWithExactly(1, 2));
    });
  });

  s.describe("#[assertion]", s => {
    s.test("runs assertion's matcher", t => {
      let run = sinon.stub().returns({ passed: true, failure: null });
      let assertions = new Assertions([createMatcher({ name: 'isValid', run })]);

      assertions.isValid(1, 2);

      t.assert(run.calledOnceWithExactly(1, 2));
    });

    s.test("throws AssertionFailedError when matcher doesn't pass", t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid', run: () => ({ passed: false, failure }) })]);
      let thrownError;

      try {
        assertions.isValid();
      } catch (error) {
        thrownError = error;
      }

      t.equal(AssertionFailedError.isAssertionFailedError(thrownError), true);
      t.equal(thrownError.failure, failure);
    });

    s.test("sets error stack to assertion call site", t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid', run: () => ({ passed: false, failure }) })]);
      let thrownError;

      function callAssertion() {
        assertions.isValid();
      }

      try {
        callAssertion();
      } catch (error) {
        thrownError = error;
      }

      let [, firstFrame] = thrownError.stack.split('\n');
      t.match(firstFrame, /^\s+at callAssertion /);
    });

    s.test("sets argument error stack to assertion call site", t => {
      let error = new AssertionArgumentError('invalid');
      let assertions = new Assertions([createMatcher({ name: 'isValid', run: () => { throw error; } })]);
      let thrownError;

      function callAssertion() {
        assertions.isValid();
      }

      try {
        callAssertion();
      } catch (caughtError) {
        thrownError = caughtError;
      }

      let [header, firstFrame] = thrownError.stack.split('\n');
      t.equal(thrownError, error);
      t.equal(header, 'AssertionArgumentError: invalid');
      t.match(firstFrame, /^\s+at callAssertion /);
    });

    s.test("rethrows other matcher errors as is", t => {
      let error = new Error('unexpected');
      let originalStack = error.stack;
      let assertions = new Assertions([createMatcher({ name: 'isValid', run: () => { throw error; } })]);
      let thrownError;

      try {
        assertions.isValid();
      } catch (caughtError) {
        thrownError = caughtError;
      }

      t.equal(thrownError, error);
      t.equal(thrownError.stack, originalStack);
    });
  });

  s.describe("#async.[assertion]", s => {
    s.test("runs assertion's matcher", async t => {
      let run = sinon.stub().resolves({ passed: true, failure: null });
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true, run })]);

      await assertions.async.isValid(1, 2);

      t.assert(run.calledOnceWithExactly(1, 2));
    });

    s.test("rejects with AssertionFailedError when matcher doesn't pass", async t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true, run: async () => ({ passed: false, failure }) })]);
      let thrownError;

      try {
        await assertions.async.isValid();
      } catch (error) {
        thrownError = error;
      }

      t.equal(AssertionFailedError.isAssertionFailedError(thrownError), true);
      t.equal(thrownError.failure, failure);
    });

    s.test("sets error stack to assertion call site", async t => {
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true, run: async () => ({ passed: false, failure }) })]);
      let thrownError;

      async function callAssertion() {
        await assertions.async.isValid();
      }

      try {
        await callAssertion();
      } catch (error) {
        thrownError = error;
      }

      let [, firstFrame] = thrownError.stack.split('\n');
      t.match(firstFrame, /^\s+at callAssertion /);
    });

    s.test("sets argument error stack to assertion call site", async t => {
      let error = new AssertionArgumentError('invalid');
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true, run: async () => { throw error; } })]);
      let thrownError;

      async function callAssertion() {
        await assertions.async.isValid();
      }

      try {
        await callAssertion();
      } catch (caughtError) {
        thrownError = caughtError;
      }

      let [header, firstFrame] = thrownError.stack.split('\n');
      t.equal(thrownError, error);
      t.equal(header, 'AssertionArgumentError: invalid');
      t.match(firstFrame, /^\s+at callAssertion /);
    });

    s.test("rethrows other matcher errors as is", async t => {
      let error = new Error('unexpected');
      let originalStack = error.stack;
      let assertions = new Assertions([createMatcher({ name: 'isValid', isAsync: true, run: async () => { throw error; } })]);
      let thrownError;

      try {
        await assertions.async.isValid();
      } catch (caughtError) {
        thrownError = caughtError;
      }

      t.equal(thrownError, error);
      t.equal(thrownError.stack, originalStack);
    });
  });
});
