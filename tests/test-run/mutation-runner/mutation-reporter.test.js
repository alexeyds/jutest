import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationReporter } from "#test-run/mutation-runner/mutation-reporter";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";
import { OutputMock } from "#tests/support/output-mock.js";

let baselineReporter = {
  onRunEnd() {},
};

async function report(addResults, { baselineRunResult={ success: true }, ...options }={}) {
  let output = new OutputMock();
  let runResultBuilder = new MutationRunResultBuilder();
  runResultBuilder.setBaselineRunResult(baselineRunResult);
  addResults(runResultBuilder);

  let reporter = new MutationReporter({ output, rootDir: "/project" }, { baselineReporter, ...options });
  await reporter.onRunEnd(runResultBuilder.result);

  return output.text;
}

async function reportCase(caseOptions) {
  return await report(builder => builder.addCaseResult(buildCaseResult(caseOptions)));
}

function buildCaseResult({
  file="/project/price.txt",
  title="no tax",
  failedTestGroups=[],
  runtimeErrorGroups=[],
  notLoadedSourceOverrides=[],
  passedTests=[],
}={}) {
  let failedCount = failedTestGroups.flatMap(({ tests }) => tests).length;
  let passedResults = passedTests.map(node => [node.id, TestNodeResult.passed(node, { duration: 1 })]);

  return {
    file,
    title,
    failedTestGroups,
    runtimeErrorGroups,
    notLoadedSourceOverrides,
    hasFailedTests: failedCount > 0,
    testCounts: { total: failedCount + passedTests.length, failed: failedCount, passed: passedTests.length },
    runResult: { testResults: Object.fromEntries(passedResults) },
  };
}

function buildGroup({ error="AssertionFailedError", isAssertionFailure=true, tests=buildTests(1) }={}) {
  return { error, isAssertionFailure, tests };
}

function buildTests(count) {
  return Array.from({ length: count }, (_, index) => ({ id: `#${index + 1}`, fullName: `test ${index + 1}` }));
}

jutest("MutationReporter", s => {
  s.describe("cases", s => {
    s.test("lists failed tests grouped by error", async t => {
      let text = await reportCase({
        failedTestGroups: [
          buildGroup({ tests: [{ id: "#1", fullName: "price adds tax" }] }),
          buildGroup({
            error: "TypeError: no price",
            isAssertionFailure: false,
            tests: [{ id: "#2", fullName: "price rounds" }],
          }),
        ],
        passedTests: [{ id: "#3", fullName: "price has currency" }],
      });

      t.includes(text, [
        "./price.txt",
        "",
        "  1) no tax: 2/3 tests failed",
        "     AssertionFailedError",
        "       - price adds tax",
        "     TypeError: no price",
        "       - price rounds",
      ].join("\n"));
    });

    s.test("lists up to 10 assertion failures", async t => {
      let text = await reportCase({ failedTestGroups: [buildGroup({ tests: buildTests(12) })] });

      t.includes(text, "- test 10\n       (...2 more tests)");
      t.excludes(text, "- test 11");
    });

    s.test("lists up to 3 tests for other errors", async t => {
      let failedTestGroups = [buildGroup({ error: "TypeError", isAssertionFailure: false, tests: buildTests(4) })];
      let text = await reportCase({ failedTestGroups });

      t.includes(text, "- test 3\n       (...1 more test)");
      t.excludes(text, "- test 4");
    });

    s.test("highlights cases without failed tests", async t => {
      let text = await reportCase({ passedTests: buildTests(4) });
      t.includes(text, "1) no tax: NO TESTS FAILED, 4/4 passed");
    });

    s.test("lists errors outside of tests", async t => {
      let text = await reportCase({
        runtimeErrorGroups: [{ error: "SyntaxError: oops", titles: ["File /project/price.test.js failed to load"] }],
      });

      t.includes(text, [
        "     Errors outside of tests:",
        "       SyntaxError: oops",
        "         - File ./price.test.js failed to load",
      ].join("\n"));
    });

    s.test("lists mutated files that were never loaded", async t => {
      let text = await reportCase({ notLoadedSourceOverrides: ["/project/price.js", "/project/tax.js"] });
      t.includes(text, "     Never loaded: ./price.js, ./tax.js");
    });

    s.test("lists up to 10 tests of the file that never failed", async t => {
      let text = await reportCase({ passedTests: buildTests(11) });

      t.includes(text, "  Never failed:\n    - test 1\n");
      t.includes(text, "    - test 10\n    (...1 more test)");
    });
  });

  s.describe("summary", s => {
    s.test("counts cases and lists the ones without failed tests", async t => {
      let text = await report(builder => {
        builder.addCaseResult(buildCaseResult({ title: "no tax", failedTestGroups: [buildGroup()] }));
        builder.addCaseResult(buildCaseResult({ file: "/project/cart.txt", title: "empty cart" }));
      });

      t.includes(text, "Total: 2, No tests failed: 1\n  - ./cart.txt: empty cart\n");
    });
  });

  s.describe("invalid mutations", s => {
    s.test("reports errors of the run", async t => {
      let text = await report(builder => builder.addErrors(["Can't read /project/missing (ENOENT)"]));

      t.includes(text, "1) Can't read ./missing (ENOENT)");
      t.includes(text, "Mutations were not run");
    });

    s.test("groups errors of files and cases by file", async t => {
      let text = await report(builder => {
        builder.addFileErrors("/project/price.txt", ["Invalid syntax", "File has no cases"]);
        builder.addCaseErrors("/project/cart.txt", "empty cart", ["search text was not found"]);
      });

      t.includes(text, "./price.txt\n\n  1) Invalid syntax\n  2) File has no cases\n");
      t.includes(text, "./cart.txt\n\n  1) empty cart: search text was not found\n");
      t.includes(text, "Mutations were not run");
    });
  });

  s.describe("failed baseline", s => {
    s.test("is passed to the reporter of test runs", async t => {
      let baselineRunResult = { success: false };
      let reportedResults = [];

      let text = await report(() => {}, {
        baselineRunResult,
        baselineReporter: { onRunEnd: runResult => reportedResults.push(runResult) },
      });

      t.same(reportedResults, [baselineRunResult]);
      t.equal(text, "Mutations were not run: tests fail without them\n\n");
    });
  });
});
