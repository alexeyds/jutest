import { jutest } from "jutest-stable";
import { serializeError } from "#utils/serialize-error";

function errorWithStack(stack, message="oops") {
  let error = new Error(message);
  error.stack = stack;
  return error;
}

jutest.describe("serializeError", s => {
  s.test("splits error stack into header and frames", t => {
    let error = errorWithStack("TypeError: oops\n    at first (file.js:1:1)\n    at second (file.js:2:2)");

    t.same(serializeError(error), {
      message: "oops",
      header: "TypeError: oops",
      stack: "    at first (file.js:1:1)\n    at second (file.js:2:2)",
    });
  });

  s.test("keeps multiline messages in header", t => {
    let error = errorWithStack("Error: first line\nsecond line\n    at first (file.js:1:1)", "first line\nsecond line");

    t.same(serializeError(error), {
      message: "first line\nsecond line",
      header: "Error: first line\nsecond line",
      stack: "    at first (file.js:1:1)",
    });
  });

  s.test("serializes real errors with error type in header", t => {
    let { message, header, stack } = serializeError(new TypeError("oops"));

    t.equal(message, "oops");
    t.equal(header, "TypeError: oops");
    t.match(stack, /^\s+at /);
  });

  s.test("uses whole stack as header when it has no frames", t => {
    let error = errorWithStack("Error: oops");

    t.same(serializeError(error), { message: "oops", header: "Error: oops", stack: null });
  });

  s.test("removes frames below user code boundary", t => {
    let error = errorWithStack("Error: oops\n    at first (file.js:1:1)\n    at async runJutestUserCode (lib.js:1:1)\n    at second (lib.js:2:2)");

    t.same(serializeError(error), { message: "oops", header: "Error: oops", stack: "    at first (file.js:1:1)" });
  });

  s.test("uses null stack when there are no frames above user code boundary", t => {
    let error = errorWithStack("Error: oops\n    at runJutestUserCode (lib.js:1:1)");

    t.same(serializeError(error), { message: "oops", header: "Error: oops", stack: null });
  });

  s.test("uses error name and message as header when stack starts with frames", t => {
    let error = errorWithStack("    at first (file.js:1:1)");

    t.same(serializeError(error), { message: "oops", header: "Error: oops", stack: "    at first (file.js:1:1)" });
  });

  s.test("uses error name and message as header when error has no stack", t => {
    let error = new RangeError("oops");
    error.stack = undefined;

    t.same(serializeError(error), { message: "oops", header: "RangeError: oops", stack: null });
  });

  s.test("serializes thrown strings as is", t => {
    t.same(serializeError("oops"), { message: "oops", header: "oops", stack: null });
  });

  s.test("inspects other thrown values", t => {
    t.same(serializeError({ code: 1 }), { message: "{ code: 1 }", header: "{ code: 1 }", stack: null });
    t.same(serializeError(undefined), { message: "undefined", header: "undefined", stack: null });
  });

  s.test("serializes objects without prototype", t => {
    let { message } = serializeError(Object.create(null));

    t.equal(message, "[Object: null prototype] {}");
  });

  s.test("builds result that can be passed between workers", t => {
    let serializedError = serializeError(new TypeError("oops"));

    t.same(structuredClone(serializedError), serializedError);
  });
});
