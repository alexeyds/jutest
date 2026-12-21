import { jutest } from "jutest";
import { AssertionFailedError, AssertionFailure, AssertionFailureSerializer } from "#assertions/failures/index";
import { presentError } from "#reporters/presenters/error";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = import.meta.dirname;

function present(error) {
  return presentError(error, { output: new OutputMock(), rootDir });
}

function serializedError(attributes) {
  return { message: "oops", header: "Error: oops", stack: null, assertionFailure: null, ...attributes };
}

jutest.describe("presentError", s => {
  s.test("presents message, source line and stack", async t => {
    let text = await present(serializedError({ stack: `    at ${import.meta.url}:1:1` }));

    t.equal(text, [
      "<red>Error: oops</red>",
      "",
      `<yellow>import { jutest } from "jutest";</yellow>`,
      "  <cyan>at ./error.test.js:1:1</cyan>",
    ].join('\n'));
  });

  s.test("highlights source frame if there are other frames", async t => {
    let text = await present(serializedError({ stack: `    at JSON.parse (<anonymous>)\n    at ${import.meta.url}:1:1` }));

    t.includes(text, "  <cyan>at JSON.parse (<anonymous>)</cyan>\n  <yellow>at ./error.test.js:1:1</yellow>");
  });

  s.test("presents errors without a stack", async t => {
    t.equal(await present(serializedError()), "<red>Error: oops</red>\n\n<yellow>(no stack trace)</yellow>");
  });

  s.test("only presents message if all frames are internal", async t => {
    let text = await present(serializedError({ stack: "    at compile (node:internal/modules/esm/utils:1:1)" }));
    t.equal(text, "<red>Error: oops</red>");
  });

  s.test("presents errors without a message", async t => {
    let text = await present(serializedError({ message: "", header: "TypeError" }));
    t.includes(text, "<red>TypeError (no message)</red>");
  });

  s.test("presents details of assertion failures", async t => {
    let failure = AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 });
    let error = AssertionFailureSerializer.serializeErrorWithFailure(new AssertionFailedError({ failure }));

    t.includes(await present(error), "<red>expected: 2\n     got: 1\n\n(operator: equal)</red>");
  });
});
