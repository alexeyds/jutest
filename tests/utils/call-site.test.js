import { fileURLToPath } from "url";
import { jutest } from "jutest-stable";
import { CallSite } from "#utils/call-site";

jutest.describe("CallSite", s => {
  s.describe("#frames", s => {
    s.test("starts with caller frame", t => {
      function captureInCaller() {
        return new CallSite();
      }

      let [firstFrame] = captureInCaller().frames.split('\n');

      t.match(firstFrame, /^\s+at captureInCaller /);
      t.includes(firstFrame, import.meta.url);
    });

    s.test("excludes callee and everything above it", t => {
      function calleeFunction() {
        return new CallSite(calleeFunction);
      }

      function callerFunction() {
        return calleeFunction();
      }

      let { frames } = callerFunction();

      t.match(frames, /^\s+at callerFunction /);
      t.excludes(frames, 'calleeFunction');
    });

    s.test("excludes stack header", t => {
      t.doesNotMatch(new CallSite().frames, /^Error/);
    });
  });

  s.describe("#location", s => {
    s.test("points to caller file", t => {
      let { location } = new CallSite();

      t.equal(location.file, fileURLToPath(import.meta.url));
    });

    s.test("points to caller line", t => {
      let firstCallSite = new CallSite();
      let secondCallSite = new CallSite();

      t.equal(secondCallSite.location.line, firstCallSite.location.line + 1);
    });

    s.test("includes caller column", t => {
      let { location } = new CallSite();

      t.equal(typeof location.column, 'number');
    });

    s.test("returns null when there are no frames", t => {
      let stackTraceLimit = Error.stackTraceLimit;
      Error.stackTraceLimit = 0;

      try {
        t.equal(new CallSite().location, null);
      } finally {
        Error.stackTraceLimit = stackTraceLimit;
      }
    });
  });

  s.describe("#linesIn", s => {
    let ownFile = fileURLToPath(import.meta.url);

    s.test("returns lines of all frames in the given file starting from the caller", t => {
      function captureInHelper() {
        return new CallSite();
      }

      let callSite = captureInHelper();
      let currentLine = new CallSite().location.line;

      t.same(callSite.linesIn(ownFile), [callSite.location.line, currentLine - 1]);
    });

    s.test("returns no lines for files that are not in the stack", t => {
      t.same(new CallSite().linesIn('/project/other.js'), []);
    });
  });

  s.describe("#attachTo", s => {
    function attachInCaller(throwable) {
      return new CallSite().attachTo(throwable);
    }

    s.test("returns the same error", t => {
      let error = new Error('oops');

      t.equal(attachInCaller(error), error);
    });

    s.test("sets stack from error header and caller frames", t => {
      let error = attachInCaller(new TypeError('oops'));

      t.match(error.stack, /^TypeError: oops\n\s+at attachInCaller /);
    });

    s.test("reflects changes made to error after attaching", t => {
      let error = attachInCaller(new Error('oops'));
      error.message = 'changed';

      t.match(error.stack, /^Error: changed\n/);
    });

    s.test("allows stack to be reassigned", t => {
      let error = attachInCaller(new Error('oops'));
      error.stack = 'custom stack';

      t.equal(error.stack, 'custom stack');
    });

    s.test("keeps stack non-enumerable", t => {
      let error = attachInCaller(new Error('oops'));

      t.equal(Object.prototype.propertyIsEnumerable.call(error, 'stack'), false);
    });

    s.test("uses only error header when there are no frames", t => {
      let stackTraceLimit = Error.stackTraceLimit;
      Error.stackTraceLimit = 0;

      try {
        t.equal(attachInCaller(new Error('oops')).stack, 'Error: oops');
      } finally {
        Error.stackTraceLimit = stackTraceLimit;
      }
    });

    s.test("returns non-error throwables as is", t => {
      let throwable = { message: 'oops' };

      t.equal(attachInCaller(throwable), throwable);
      t.equal(Object.hasOwn(throwable, 'stack'), false);
      t.equal(attachInCaller('oops'), 'oops');
    });
  });
});
