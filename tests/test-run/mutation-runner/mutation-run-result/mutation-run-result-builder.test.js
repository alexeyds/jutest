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
    s.test("adds errors to the run", (t, { builder }) => {
      builder.addErrors(["No locations were given"]);
      builder.addErrors(["No files were found", "Can't read price.txt"]);

      t.same(builder.result.errors, ["No locations were given", "No files were found", "Can't read price.txt"]);
    });
  });

  s.describe("#addFileErrors", s => {
    s.test("groups errors by file", (t, { builder }) => {
      builder.addFileErrors("price.txt", ["File has no cases"]);
      builder.addFileErrors("cart.txt", ["Invalid syntax"]);
      builder.addFileErrors("price.txt", ["No tests are listed"]);

      t.same(builder.result.errors, []);
      t.same(fileFields(builder.result), [
        { file: "price.txt", errors: ["File has no cases", "No tests are listed"], cases: [] },
        { file: "cart.txt", errors: ["Invalid syntax"], cases: [] },
      ]);
    });
  });

  s.describe("#addCaseErrors", s => {
    s.test("adds the case to its file", (t, { builder }) => {
      builder.addCaseErrors("price.txt", "no tax", ["search text was not found"]);

      t.same(fileFields(builder.result), [
        {
          file: "price.txt",
          errors: [],
          cases: [{ title: "no tax", errors: ["search text was not found"], caseResult: null }],
        },
      ]);
    });

    s.test("groups errors by case", (t, { builder }) => {
      builder.addCaseErrors("price.txt", "no tax", ["first"]);
      builder.addCaseErrors("price.txt", "no discount", ["second"]);
      builder.addCaseErrors("price.txt", "no tax", ["third"]);

      let [{ cases }] = builder.result.files;

      t.same(cases, [
        { title: "no tax", errors: ["first", "third"], caseResult: null },
        { title: "no discount", errors: ["second"], caseResult: null },
      ]);
    });

    s.test("keeps cases with the same title in different files apart", (t, { builder }) => {
      builder.addCaseErrors("price.txt", "no tax", ["first"]);
      builder.addCaseErrors("cart.txt", "no tax", ["second"]);

      let [priceFile, cartFile] = builder.result.files;

      t.same(priceFile.cases, [{ title: "no tax", errors: ["first"], caseResult: null }]);
      t.same(cartFile.cases, [{ title: "no tax", errors: ["second"], caseResult: null }]);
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
    s.test("adds the result to its file and case", (t, { builder }) => {
      let caseResult = { file: "price.txt", title: "no tax" };
      builder.addCaseResult(caseResult);

      t.same(fileFields(builder.result), [
        {
          file: "price.txt",
          errors: [],
          cases: [{ title: "no tax", errors: [], caseResult }],
        },
      ]);
    });
  });
});
