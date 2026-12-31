import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationReporter } from "#test-run/mutation-runner/mutation-reporter";
import { MutationRunResultBuilder } from "#test-run/mutation-runner/mutation-run-result/index";
import { OutputMock } from "#tests/support/output-mock.js";

let baselineReporter = {
  onRunEnd() {},
};

async function report(addResults, { baselineRunResult={ success: true }, verbose=false, ...options }={}) {
  let output = new OutputMock();
  let runResultBuilder = new MutationRunResultBuilder();
  runResultBuilder.setBaselineRunResult(baselineRunResult);
  addResults(runResultBuilder);

  let context = { output, rootDir: "/project", runCommand: "yarn check-mutations", verbose };
  let reporter = new MutationReporter(context, { baselineReporter, ...options });
  await reporter.onRunEnd(runResultBuilder.result);

  return output.text;
}

async function reportCase(caseOptions, reportOptions) {
  return await report(builder => builder.addCaseResult(buildCaseResult(caseOptions)), reportOptions);
}

function buildCaseResult({
  file="/project/price.txt",
  title="no tax",
  lineNumber=4,
  fileCaseCount=1,
  failedTestGroups=[],
  failedTestResults=[],
  runtimeErrorGroups=[],
  notLoadedSourceOverrides=[],
  sourceOverrides={},
  passedTests=[],
  baselineTestCount=0,
  notRunTestCount=0,
}={}) {
  let failedCount = failedTestGroups.flatMap(({ tests }) => tests).length;
  let passedResults = passedTests.map(node => [node.id, TestNodeResult.passed(node, { duration: 1 })]);

  return {
    file,
    title,
    lineNumber,
    fileCaseCount,
    failedTestGroups,
    failedTestResults,
    runtimeErrorGroups,
    notLoadedSourceOverrides,
    sourceOverrides,
    hasFailedTests: failedCount > 0,
    baselineTestCount,
    notRunTestCount,
    testCounts: { failed: failedCount, passed: passedTests.length },
    runResult: { testResults: Object.fromEntries(passedResults) },
  };
}

function buildGroup({ error="AssertionFailedError", isAssertionFailure=true, tests=buildTests(1) }={}) {
  return { error, isAssertionFailure, tests };
}

function buildTests(count) {
  return Array.from({ length: count }, (_, index) => ({ id: `#${index + 1}`, fullName: `test ${index + 1}` }));
}

function buildError(message) {
  return Object.assign(new Error(message), { stack: `Error: ${message}\n    at /project/price.js:1:7` });
}

function buildRuntimeErrorGroup({
  message="oops",
  stack="    at /project/price.js:7:7",
  titles=["File /project/price.test.js failed to load"],
}={}) {
  return { error: { message, header: `Error: ${message}`, stack }, titles };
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
        baselineTestCount: 3,
      });

      t.includes(text, [
        "./price.txt",
        "",
        "  :4 no tax",
        "    Noticed: 2/3 tests failed",
        "",
        "    AssertionFailedError",
        "      - price adds tax",
        "    TypeError: no price",
        "      - price rounds",
      ].join("\n"));
    });

    s.test("lists up to 10 assertion failures", async t => {
      let text = await reportCase({ failedTestGroups: [buildGroup({ tests: buildTests(12) })] });

      t.includes(text, "- test 10\n      (...2 more tests)");
      t.excludes(text, "- test 11");
    });

    s.test("lists up to 3 tests for other errors", async t => {
      let failedTestGroups = [buildGroup({ error: "TypeError", isAssertionFailure: false, tests: buildTests(4) })];
      let text = await reportCase({ failedTestGroups });

      t.includes(text, "- test 3\n      (...1 more test)");
      t.excludes(text, "- test 4");
    });

    s.test("highlights cases without failed tests", async t => {
      let text = await reportCase({ passedTests: buildTests(4), baselineTestCount: 4 });
      t.includes(text, "  :4 no tax\n    NOT NOTICED: 0/4 tests failed\n\n");
    });

    s.test("shows how many tests couldn't run", async t => {
      let text = await reportCase({ passedTests: buildTests(4), baselineTestCount: 5, notRunTestCount: 1 });
      t.includes(text, "NOT NOTICED: 0/5 tests failed, 1 couldn't run");
    });

    s.test("shows details of errors outside of tests", async t => {
      let text = await reportCase({ runtimeErrorGroups: [buildRuntimeErrorGroup()] });

      t.includes(text, [
        "    Errors outside of tests:",
        "      - File ./price.test.js failed to load",
        "        Error: oops",
      ].join("\n"));
      t.includes(text, "at ./price.js:7:7");
    });

    s.test("shows mutated source line of errors outside of tests", async t => {
      let text = await reportCase({
        runtimeErrorGroups: [buildRuntimeErrorGroup({ stack: "    at /project/price.js:1:7" })],
        sourceOverrides: { "/project/price.js": "price.subtract(10);" },
      });

      t.includes(text, "price.subtract(10);\n          at ./price.js:1:7 (mutated)");
    });

    s.test("shows details once for errors with the same cause", async t => {
      let titles = ["File /project/price.test.js failed to load", "File /project/cart.test.js failed to load"];
      let text = await reportCase({ runtimeErrorGroups: [buildRuntimeErrorGroup({ titles })] });

      t.includes(text, [
        "      - File ./price.test.js failed to load",
        "      - File ./cart.test.js failed to load",
        "        Error: oops",
      ].join("\n"));
    });

    s.test("only shows titles of errors outside of tests without details", async t => {
      let text = await reportCase({ runtimeErrorGroups: [{ error: null, titles: ["Run stopped"] }] });
      t.includes(text, "    Errors outside of tests:\n      - Run stopped\n\n");
    });

    s.test("shows up to 3 errors outside of tests", async t => {
      let messages = ["error 1", "error 2", "error 3", "error 4"];
      let text = await reportCase({ runtimeErrorGroups: messages.map(message => buildRuntimeErrorGroup({ message })) });

      t.includes(text, "Error: error 3");
      t.includes(text, "\n      (...1 more error)");
      t.excludes(text, "error 4");
    });

    s.test("lists mutated files that were never loaded", async t => {
      let text = await reportCase({ notLoadedSourceOverrides: ["/project/price.js", "/project/tax.js"] });
      t.includes(text, "    Never loaded: ./price.js, ./tax.js");
    });

    s.test("lists up to 10 tests of the file that never failed", async t => {
      let text = await reportCase({ passedTests: buildTests(11) });

      t.includes(text, "  Never failed:\n    - test 1\n");
      t.includes(text, "    - test 10\n    (...1 more test)");
    });

    s.test("doesn't list tests that never failed if only some cases of the file were run", async t => {
      let text = await reportCase({ passedTests: buildTests(1), fileCaseCount: 2 });

      t.includes(text, ":4 no tax");
      t.excludes(text, "Never failed");
    });
  });

  s.describe("verbose cases", s => {
    s.test("show full errors of failed tests instead of groups", async t => {
      let text = await reportCase({
        failedTestGroups: [buildGroup()],
        failedTestResults: [
          TestNodeResult.failed({ id: "#1", fullName: "price adds tax" }, { errors: [buildError("no tax")], duration: 1 }),
          TestNodeResult.failed({ id: "#2", fullName: "price rounds" }, { errors: [buildError("not round")], duration: 1 }),
        ],
        sourceOverrides: { "/project/price.js": "price.subtract(10);" },
      }, { verbose: true });

      t.includes(text, [
        "    - price adds tax",
        "      Error: no tax",
        "",
        "      price.subtract(10);",
        "        at ./price.js:1:7 (mutated)",
        "",
        "    - price rounds",
        "      Error: not round",
      ].join("\n"));
      t.excludes(text, "AssertionFailedError");
    });

    s.test("show all errors of a test", async t => {
      let errors = [buildError("test failed"), buildError("teardown failed")];
      let failedTestResults = [TestNodeResult.failed({ id: "#1", fullName: "price adds tax" }, { errors, duration: 1 })];
      let text = await reportCase({ failedTestResults }, { verbose: true });

      t.includes(text, "    - price adds tax\n      1) Error: test failed\n");
      t.includes(text, "\n\n      2) Error: teardown failed\n");
    });

    s.test("don't shorten lists", async t => {
      let messages = ["error 1", "error 2", "error 3", "error 4"];
      let text = await reportCase({
        runtimeErrorGroups: messages.map(message => buildRuntimeErrorGroup({ message })),
        passedTests: buildTests(11),
      }, { verbose: true });

      t.includes(text, "Error: error 4");
      t.includes(text, "- test 11");
      t.excludes(text, "more");
    });
  });

  s.describe("summary", s => {
    s.test("only counts cases if tests failed in all of them", async t => {
      let text = await reportCase({ failedTestGroups: [buildGroup()] });
      t.equal(text.endsWith("\n\nTotal: 1, Not noticed: 0\n\n"), true);
    });

    s.test("shows commands for running cases without failed tests again", async t => {
      let text = await report(builder => {
        builder.addCaseResult(buildCaseResult({ lineNumber: 4 }));
        builder.addCaseResult(buildCaseResult({ lineNumber: 12, failedTestGroups: [buildGroup()] }));
        builder.addCaseResult(buildCaseResult({ lineNumber: 20 }));
        builder.addCaseResult(buildCaseResult({ file: "/project/cart.txt", lineNumber: 5 }));
      });

      t.includes(text, [
        "Total: 4, Not noticed: 3",
        "",
        "yarn check-mutations ./price.txt:4,20 # 2 not noticed",
        "yarn check-mutations ./cart.txt:5 # 1 not noticed",
        "",
      ].join("\n"));
    });
  });

  s.describe("invalid mutations", s => {
    s.test("lists errors with their location and case", async t => {
      let text = await report(builder => builder.addErrors([
        { message: "Can't read /project/missing (ENOENT)" },
        { file: "/project/price.txt", message: "File has no cases" },
        { file: "/project/price.txt", lineNumber: 2, message: "Can't read /project/price.test.js (ENOENT)" },
        { file: "/project/cart.txt", lineNumber: 6, caseTitle: "empty cart", message: "search text was not found" },
      ]));

      t.equal(text, [
        "Invalid mutations:",
        "  - Can't read ./missing (ENOENT)",
        "  - ./price.txt",
        "    File has no cases",
        "  - ./price.txt:2",
        "    Can't read ./price.test.js (ENOENT)",
        "  - ./cart.txt:6",
        "    empty cart: search text was not found",
        "",
        "Mutations were not run",
        "",
        "",
      ].join("\n"));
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
