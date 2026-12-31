import { jutest } from "jutest-stable";
import { AssertionFailedError, AssertionFailure, AssertionFailureSerializer } from "#assertions/failures/index";
import { presentError } from "#reporters/presenters/error";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = import.meta.dirname;

function present(error, { sourceOverrides }={}) {
  return presentError(error, { output: new OutputMock(), rootDir, sourceOverrides });
}

function serializedError(attributes) {
  return { message: "oops", header: "Error: oops", stack: null, assertionFailure: null, ...attributes };
}

jutest.describe("presentError", s => {
  s.test("presents message, source line and stack", async t => {
    let text = await present(serializedError({ stack: `    at ${import.meta.url}:1:1` }));

    t.includes(text, "Error: oops");
    t.includes(text, `import { jutest } from "jutest-stable";`);
    t.includes(text, "at ./error.test.js:1:1");
  });

  s.test("presents all frames and source line of the project one", async t => {
    let text = await present(serializedError({ stack: `    at JSON.parse (<anonymous>)\n    at ${import.meta.url}:1:1` }));

    t.includes(text, `import { jutest } from "jutest-stable";`);
    t.includes(text, "at JSON.parse (<anonymous>)");
    t.includes(text, "at ./error.test.js:1:1");
  });

  s.test("presents mutated source line and marks locations in mutated files", async t => {
    let error = serializedError({ stack: `    at ${import.meta.url}:1:1\n    at ${rootDir}/price.test.js:7:7` });
    let text = await present(error, { sourceOverrides: { [import.meta.filename]: "price.subtract(10);" } });

    t.includes(text, [
      "price.subtract(10);",
      "  at ./error.test.js:1:1 (mutated)",
      "  at ./price.test.js:7:7",
    ].join("\n"));
    t.equal(text.match(/\(mutated\)/g).length, 1);
  });

  s.test("presents errors without a stack", async t => {
    let text = await present(serializedError());

    t.includes(text, "Error: oops");
    t.includes(text, "no stack trace");
  });

  s.test("only presents message if all frames are internal", async t => {
    let text = await present(serializedError({ stack: "    at compile (node:internal/modules/esm/utils:1:1)" }));
    t.equal(text, "Error: oops");
  });

  s.test("presents errors without a message", async t => {
    let text = await present(serializedError({ message: "", header: "TypeError" }));
    t.includes(text, "TypeError (no message)");
  });

  s.test("presents details of assertion failures", async t => {
    let failure = AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 });
    let error = AssertionFailureSerializer.serializeErrorWithFailure(new AssertionFailedError({ failure }));

    let text = await present(error);

    t.includes(text, "expected: 2");
    t.includes(text, "got: 1");
  });
});
