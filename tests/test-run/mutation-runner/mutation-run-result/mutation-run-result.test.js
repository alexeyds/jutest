import { jutest } from "jutest-stable";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";

function buildCaseResult({ file="price.txt", title="no tax", hasFailedTests=true }={}) {
  return { file, title, hasFailedTests };
}

jutest("MutationRunResult", s => {
  s.setup(() => {
    return { builder: new MutationRunResultBuilder() };
  });

  s.describe("#success", s => {
    s.test("is true without errors", (t, { builder }) => {
      t.equal(builder.result.success, true);
    });

    s.test("is false if the run has errors", (t, { builder }) => {
      builder.addErrors([{ message: "No files were found" }]);
      t.equal(builder.result.success, false);
    });

    s.test("depends on the baseline run", (t, { builder }) => {
      builder.setBaselineRunResult({ success: true });
      t.equal(builder.result.success, true);

      builder.setBaselineRunResult({ success: false });
      t.equal(builder.result.success, false);
    });

    s.test("is false if any case has no failed tests", (t, { builder }) => {
      builder.addCaseResult(buildCaseResult({ title: "no tax", hasFailedTests: true }));
      t.equal(builder.result.success, true);

      builder.addCaseResult(buildCaseResult({ title: "free", hasFailedTests: false }));
      t.equal(builder.result.success, false);
    });
  });

  s.describe("#hasErrors", s => {
    s.test("is true if any errors were added", (t, { builder }) => {
      t.equal(builder.result.hasErrors, false);

      builder.addErrors([{ message: "No files were found" }]);
      t.equal(builder.result.hasErrors, true);
    });

    s.test("doesn't depend on the baseline run", (t, { builder }) => {
      builder.setBaselineRunResult({ success: false });
      t.equal(builder.result.hasErrors, false);
    });
  });

  s.describe("#caseResults", s => {
    s.test("returns results of cases from all files", (t, { builder }) => {
      let priceResult = buildCaseResult({ file: "price.txt" });
      let cartResult = buildCaseResult({ file: "cart.txt" });
      builder.addCaseResult(priceResult);
      builder.addCaseResult(cartResult);

      t.same(builder.result.caseResults, [priceResult, cartResult]);
    });
  });

  s.describe("#caseResultsWithoutFailedTests", s => {
    s.test("returns only results without failed tests", (t, { builder }) => {
      let unnoticedResult = buildCaseResult({ title: "free", hasFailedTests: false });
      builder.addCaseResult(buildCaseResult({ title: "no tax", hasFailedTests: true }));
      builder.addCaseResult(unnoticedResult);

      t.same(builder.result.caseResultsWithoutFailedTests, [unnoticedResult]);
    });
  });
});
