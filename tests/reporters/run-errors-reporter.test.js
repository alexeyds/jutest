import { jutest } from "jutest";
import { RunErrorsReporter } from "#reporters/run-errors-reporter";
import { serializeError } from "#utils/serialize-error";
import { OutputMock } from "#tests/support/output-mock.js";

async function reportErrors(errors) {
  let output = new OutputMock();
  await new RunErrorsReporter({ output, rootDir: '/project' }).onRunEnd({ errors });

  return output.text;
}

jutest.describe("RunErrorsReporter", s => {
  s.describe("#onRunEnd", s => {
    s.test("writes nothing if there are no errors", async t => {
      t.equal(await reportErrors([]), "");
    });

    s.test("writes error details with shortened path in the title", async t => {
      let text = await reportErrors([
        { title: "File /project/user.test.js failed to load", error: serializeError("oops") },
      ]);

      t.equal(text, [
        "Errors:",
        "",
        "",
        "  1) File ./user.test.js failed to load",
        "",
        "     <red>oops</red>",
        "",
        "     <yellow>(no stack trace)</yellow>",
        "",
        "",
      ].join('\n'));
    });

    s.test("only writes title if there is no error", async t => {
      let text = await reportErrors([{ title: "Runtime crashed", error: null }]);
      t.equal(text, "Errors:\n\n\n  1) Runtime crashed\n\n");
    });
  });
});
