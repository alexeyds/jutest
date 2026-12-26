import { jutest } from "jutest-stable";
import { serializeError } from "#utils/serialize-error";

function buildError({ message="oops", stack }={}) {
  return Object.assign(new TypeError(message), { stack });
}

jutest("serializeError", s => {
  s.test("splits stack into header and frames", t => {
    let error = buildError({ stack: "TypeError: oops\n    at save (/user.js:1:2)\n    at /main.js:3:4" });

    t.same(serializeError(error), {
      message: "oops",
      header: "TypeError: oops",
      stack: "    at save (/user.js:1:2)\n    at /main.js:3:4",
    });
  });

  s.test("keeps all lines of multiline headers", t => {
    let error = buildError({ message: "oops\ndetails", stack: "TypeError: oops\ndetails\n    at /main.js:3:4" });

    t.same(serializeError(error), {
      message: "oops\ndetails",
      header: "TypeError: oops\ndetails",
      stack: "    at /main.js:3:4",
    });
  });

  s.test("keeps message lines that look like frames in the header", t => {
    let message = "invalid config\n  at line 3";
    let error = buildError({ message, stack: `TypeError: ${message}\n    at /main.js:3:4` });

    let { header, stack } = serializeError(error);

    t.equal(header, "TypeError: invalid config\n  at line 3");
    t.equal(stack, "    at /main.js:3:4");
  });

  s.test("keeps all frames when the message is only found in one of them", t => {
    let error = buildError({ message: "main", stack: "TypeError: oops\n    at /user.js:1:2\n    at /main.js:3:4" });
    t.equal(serializeError(error).stack, "    at /user.js:1:2\n    at /main.js:3:4");
  });

  s.test("removes jutest's own frames", t => {
    let error = buildError({
      stack: "TypeError: oops\n    at /user.test.js:1:2\n    at runJutestUserCode (/jutest.js:3:4)\n    at /jutest.js:5:6",
    });

    t.equal(serializeError(error).stack, "    at /user.test.js:1:2");
  });

  s.test("returns null stack when all frames are jutest's own", t => {
    let error = buildError({ stack: "TypeError: oops\n    at runJutestUserCode (/jutest.js:3:4)" });
    t.equal(serializeError(error).stack, null);
  });

  s.test("uses the whole stack as a header when it has no frames", t => {
    let { header, stack } = serializeError(buildError({ stack: "custom stack" }));

    t.equal(header, "custom stack");
    t.equal(stack, null);
  });

  s.test("builds header from the error when its stack has none", t => {
    let { header, stack } = serializeError(buildError({ stack: "    at /main.js:3:4" }));

    t.equal(header, "TypeError: oops");
    t.equal(stack, "    at /main.js:3:4");
  });

  s.test("supports errors without a stack", t => {
    t.same(serializeError(buildError({ stack: undefined })), {
      message: "oops",
      header: "TypeError: oops",
      stack: null,
    });
  });

  s.test("uses thrown strings as is", t => {
    t.same(serializeError("oops"), { message: "oops", header: "oops", stack: null });
  });

  s.test("inspects other thrown values", t => {
    t.same(serializeError({ code: 1 }), { message: "{ code: 1 }", header: "{ code: 1 }", stack: null });
    t.equal(serializeError(undefined).message, "undefined");
  });
});
