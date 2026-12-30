import { jutest } from "jutest-stable";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";

function fileFields({ files }) {
  return files.map(fileResult => ({ ...fileResult }));
}

jutest("MutationRunResultBuilder", s => {
  s.setup(() => {
    return { builder: new MutationRunResultBuilder() };
  });

  s.test("starts with an empty result", (t, { builder }) => {
    t.equal(builder.result.baselineRunResult, null);
    t.same(builder.result.errors, []);
    t.same(builder.result.files, []);
  });

  s.describe("#addErrors", s => {
    s.test("adds errors with all their details", (t, { builder }) => {
      let error = { file: "price.txt", lineNumber: 6, caseTitle: "no tax", message: "search text was not found" };
      builder.addErrors([error]);

      t.same(builder.result.errors, [error]);
    });

    s.test("sets missing details to null", (t, { builder }) => {
      builder.addErrors([{ message: "No files were found" }]);
      t.same(builder.result.errors, [{ file: null, lineNumber: null, caseTitle: null, message: "No files were found" }]);
    });

    s.test("keeps errors that were added before", (t, { builder }) => {
      builder.addErrors([{ message: "first" }]);
      builder.addErrors([{ message: "second" }]);

      t.same(builder.result.errors.map(({ message }) => message), ["first", "second"]);
    });
  });

  s.describe("#setBaselineRunResult", s => {
    s.test("adds result of the baseline run", (t, { builder }) => {
      let runResult = { success: true };
      builder.setBaselineRunResult(runResult);

      t.equal(builder.result.baselineRunResult, runResult);
    });
  });

  s.describe("#addCaseResult", s => {
    s.test("groups results by file", (t, { builder }) => {
      let noTax = { file: "price.txt", title: "no tax" };
      let emptyCart = { file: "cart.txt", title: "empty cart" };
      let noDiscount = { file: "price.txt", title: "no discount" };
      [noTax, emptyCart, noDiscount].forEach(caseResult => builder.addCaseResult(caseResult));

      t.same(fileFields(builder.result), [
        { file: "price.txt", caseResults: [noTax, noDiscount] },
        { file: "cart.txt", caseResults: [emptyCart] },
      ]);
    });
  });
});
