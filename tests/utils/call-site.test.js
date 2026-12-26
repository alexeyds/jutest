import { jutest } from "jutest-stable";
import { CallSite } from "#utils/call-site";
import { runJutestUserCode } from "#utils/user-code-boundary";

let currentFile = import.meta.filename;

function captureCaller() {
  return new CallSite(captureCaller);
}

jutest("CallSite", s => {
  s.describe("#frames", s => {
    s.test("starts with the function that created it", t => {
      function createCallSite() {
        return new CallSite();
      }

      let [firstFrame] = createCallSite().frames.split('\n');
      t.match(firstFrame, /^\s+at createCallSite /);
    });

    s.test("starts with the caller of the given function", t => {
      function callHelper() {
        return captureCaller();
      }

      let [firstFrame] = callHelper().frames.split('\n');
      t.match(firstFrame, /^\s+at callHelper /);
    });
  });

  s.describe("#location", s => {
    s.test("returns location of the first frame", t => {
      let [firstLocation, secondLocation] = [
        new CallSite().location,
        new CallSite().location,
      ];

      t.equal(firstLocation.file, currentFile);
      t.equal(secondLocation.line - firstLocation.line, 1);
    });
  });

  s.describe("#linesIn", s => {
    s.test("returns lines of all calls in the file, starting with the innermost one", async t => {
      let innerLine;

      function callHelper() {
        innerLine = new CallSite().location.line;
        return captureCaller();
      }

      let [callSite, outerLine] = await runJutestUserCode(() => [callHelper(), new CallSite().location.line]);

      t.same(callSite.linesIn(currentFile), [innerLine + 1, outerLine]);
    });

    s.test("ignores calls from other files", t => {
      t.same(new CallSite().linesIn("/project/other.js"), []);
    });
  });

  s.describe("#attachTo", s => {
    s.test("replaces stack frames of the error", t => {
      let callSite = new CallSite();
      let error = callSite.attachTo(new TypeError("oops"));

      t.equal(error.stack, `TypeError: oops\n${callSite.frames}`);
    });

    s.test("returns the same error", t => {
      let error = new Error("oops");
      t.equal(new CallSite().attachTo(error), error);
    });

    s.test("keeps stack up to date with the error's message", t => {
      let error = new CallSite().attachTo(new Error("oops"));
      error.message = "changed";

      t.equal(error.stack.split('\n')[0], "Error: changed");
    });

    s.test("allows stack to be replaced", t => {
      let error = new CallSite().attachTo(new Error("oops"));
      error.stack = "custom stack";

      t.equal(error.stack, "custom stack");
    });

    s.test("keeps stack non-enumerable", t => {
      let error = new CallSite().attachTo(new Error("oops"));
      t.same(Object.keys(error), []);
    });

    s.test("returns values that aren't errors as is", t => {
      let thrownObject = { message: "oops" };

      t.equal(new CallSite().attachTo(thrownObject), thrownObject);
      t.equal(thrownObject.stack, undefined);
      t.equal(new CallSite().attachTo("oops"), "oops");
    });
  });
});
