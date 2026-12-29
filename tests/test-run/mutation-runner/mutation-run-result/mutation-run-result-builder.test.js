import { jutest } from "jutest-stable";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";

jutest("MutationRunResultBuilder", s => {
  s.setup(() => {
    return { builder: new MutationRunResultBuilder() };
  });

  s.test("starts with an empty result", (t, { builder }) => {
    t.equal(builder.result.baselineRunResult, null);
    t.same(builder.result.errors, []);
    t.same(builder.result.files, []);
  });

  s.describe("#addError", s => {
    s.test("adds errors to the run", (t, { builder }) => {
      builder.addError("No locations were given");
      builder.addError("No files were found");

      t.same(builder.result.errors, ["No locations were given", "No files were found"]);
    });
  });

  s.describe("#addFileError", s => {
    s.test("groups errors by file", (t, { builder }) => {
      builder.addFileError("price.txt", "File has no cases");
      builder.addFileError("cart.txt", "Invalid syntax");
      builder.addFileError("price.txt", "No tests are listed");

      t.same(builder.result.errors, []);
      t.same(builder.result.files, [
        { file: "price.txt", errors: ["File has no cases", "No tests are listed"], cases: [] },
        { file: "cart.txt", errors: ["Invalid syntax"], cases: [] },
      ]);
    });
  });

  s.describe("#addCaseError", s => {
    s.test("adds the case to its file", (t, { builder }) => {
      builder.addCaseError("price.txt", "no tax", "search text was not found");

      t.same(builder.result.files, [
        {
          file: "price.txt",
          errors: [],
          cases: [{ title: "no tax", errors: ["search text was not found"], caseResult: null }],
        },
      ]);
    });

    s.test("groups errors by case", (t, { builder }) => {
      builder.addCaseError("price.txt", "no tax", "first");
      builder.addCaseError("price.txt", "no discount", "second");
      builder.addCaseError("price.txt", "no tax", "third");

      let [{ cases }] = builder.result.files;

      t.same(cases, [
        { title: "no tax", errors: ["first", "third"], caseResult: null },
        { title: "no discount", errors: ["second"], caseResult: null },
      ]);
    });

    s.test("keeps cases with the same title in different files apart", (t, { builder }) => {
      builder.addCaseError("price.txt", "no tax", "first");
      builder.addCaseError("cart.txt", "no tax", "second");

      let [priceFile, cartFile] = builder.result.files;

      t.same(priceFile.cases, [{ title: "no tax", errors: ["first"], caseResult: null }]);
      t.same(cartFile.cases, [{ title: "no tax", errors: ["second"], caseResult: null }]);
    });
  });
});
