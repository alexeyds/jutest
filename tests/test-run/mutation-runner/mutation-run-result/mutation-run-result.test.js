import { jutest } from "jutest-stable";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";

jutest("MutationRunResult", s => {
  s.setup(() => {
    return { builder: new MutationRunResultBuilder() };
  });

  s.describe("#success", s => {
    s.test("is true without errors", (t, { builder }) => {
      t.equal(builder.result.success, true);
    });

    s.test("is false if the run has errors", (t, { builder }) => {
      builder.addErrors(["No files were found"]);
      t.equal(builder.result.success, false);
    });

    s.test("is false if any file has errors", (t, { builder }) => {
      builder.addFileErrors("price.txt", ["Invalid syntax"]);
      t.equal(builder.result.success, false);
    });

    s.test("is false if any case has errors", (t, { builder }) => {
      builder.addCaseErrors("price.txt", "no tax", ["search text was not found"]);
      t.equal(builder.result.success, false);
    });

    s.test("depends on the baseline run", (t, { builder }) => {
      builder.setBaselineRunResult({ success: true });
      t.equal(builder.result.success, true);

      builder.setBaselineRunResult({ success: false });
      t.equal(builder.result.success, false);
    });
  });
});
