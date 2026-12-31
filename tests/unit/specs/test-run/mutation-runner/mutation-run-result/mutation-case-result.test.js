import { jutest } from "jutest-stable";
import { AssertionFailedError, AssertionFailure } from "#assertions/failures/index";
import { RunResultBuilder } from "#test-run/data/run-result-builder";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationCaseResult } from "#test-run/mutation-runner/mutation-run-result/index";
import { TestTree } from "#test-run/data/test-tree/index";
import { buildTestTree } from "#tests/support/build-test-tree.js";

function buildCaseResult({ failedTests={}, passedTests=[], runtimeErrors=[], mutatedFiles=[], loadedFiles=[], baselineTests=[] }={}) {
  let testNames = [...Object.keys(failedTests), ...passedTests];
  let testTree = buildTestTree("/project/price.test.js", testNames.map(name => [name]));
  let testNodes = Object.values(testTree.nodes).filter(({ type }) => type === "test");
  let runResultBuilder = new RunResultBuilder();

  let nodeResults = testNodes.map(node => {
    let errors = failedTests[node.name];
    return errors ? TestNodeResult.failed(node, { errors, duration: 1 }) : TestNodeResult.passed(node, { duration: 1 });
  });

  let events = [
    RuntimeEvents.testTreeReady(testTree, {}),
    ...nodeResults.map(RuntimeEvents.nodeEnd),
    ...runtimeErrors.map(({ title, error }) => RuntimeEvents.error(title, error)),
  ];

  events.forEach(event => runResultBuilder.processRuntimeEvent(event));

  return new MutationCaseResult({
    mutationCase: {
      file: "/project/price.txt",
      title: "no tax",
      lineNumber: 4,
      sourceOverrides: Object.fromEntries(mutatedFiles.map(file => [file, ""])),
      testFiles: [{ file: "/project/price.test.js", lines: [] }],
    },
    runResult: runResultBuilder.finish({ duration: 1, loadedSourceOverrides: loadedFiles }),
    baselineRunResult: buildRunResult({ "/project/price.test.js": baselineTests }),
  });
}

function buildRunResult(testNamesByFile={}, { skipped=[] }={}) {
  let testTrees = Object.entries(testNamesByFile).map(([file, names]) => buildTestTree(file, names.map(name => [name])));
  let testTree = testTrees.reduce(TestTree.merge, TestTree.empty());
  let skippedNodes = Object.values(testTree.nodes).filter(({ name }) => skipped.includes(name));
  let testResults = Object.fromEntries(skippedNodes.map(node => [node.id, TestNodeResult.skipped(node)]));

  return { testTree, testResults, errors: [], loadedSourceOverrides: [] };
}

function countBaselineTests({ testFiles, baseline, loaded, skipped }) {
  let { baselineTestCount } = new MutationCaseResult({
    mutationCase: { sourceOverrides: {}, testFiles },
    runResult: buildRunResult(loaded),
    baselineRunResult: buildRunResult(baseline, { skipped }),
  });

  return baselineTestCount;
}

function assertionError(message) {
  return new AssertionFailedError({ failure: AssertionFailure.message({ operator: "fail", message }) });
}

function testNamesByError({ failedTestGroups }) {
  return failedTestGroups.map(({ error, tests }) => [error, tests.map(({ name }) => name)]);
}

jutest("MutationCaseResult", s => {
  s.test("returns details of the case and its run", t => {
    let caseResult = buildCaseResult({ failedTests: { "adds tax": [new Error("oops")] }, passedTests: ["has price"] });

    t.equal(caseResult.file, "/project/price.txt");
    t.equal(caseResult.title, "no tax");
    t.equal(caseResult.lineNumber, 4);
    t.same(caseResult.testCounts, { total: 2, passed: 1, failed: 1, skipped: 0, notRun: 0 });
  });

  s.describe("#hasFailedTests", s => {
    s.test("is true if any test failed", t => {
      let caseResult = buildCaseResult({ failedTests: { "adds tax": [new Error("oops")] }, passedTests: ["has price"] });
      t.equal(caseResult.hasFailedTests, true);
    });

    s.test("is false if there were only errors outside of tests", t => {
      let caseResult = buildCaseResult({ runtimeErrors: [{ title: "File failed to load", error: new Error("oops") }] });
      t.equal(caseResult.hasFailedTests, false);
    });
  });

  s.describe("#baselineTestCount", s => {
    s.test("includes tests from files that failed to load with the mutation", t => {
      let count = countBaselineTests({
        testFiles: [{ file: "price.test.js", lines: [] }, { file: "tax.test.js", lines: [] }],
        baseline: { "price.test.js": ["has price"], "tax.test.js": ["adds tax", "rounds tax"] },
        loaded: { "price.test.js": ["has price"] },
      });

      t.equal(count, 3);
    });

    s.test("doesn't include skipped tests", t => {
      let count = countBaselineTests({
        testFiles: [{ file: "price.test.js", lines: [] }],
        baseline: { "price.test.js": ["has price", "adds tax"] },
        loaded: { "price.test.js": ["has price", "adds tax"] },
        skipped: ["adds tax"],
      });

      t.equal(count, 1);
    });

    s.test("doesn't include test files of other mutations", t => {
      let count = countBaselineTests({
        testFiles: [{ file: "price.test.js", lines: [] }],
        baseline: { "price.test.js": ["has price"], "cart.test.js": ["is empty"] },
        loaded: { "price.test.js": ["has price"] },
      });

      t.equal(count, 1);
    });

    s.test("doesn't include tests selected by lines of other mutations", t => {
      let count = countBaselineTests({
        testFiles: [{ file: "price.test.js", lines: [5] }],
        baseline: { "price.test.js": ["has price", "adds tax"] },
        loaded: { "price.test.js": ["has price"] },
      });

      t.equal(count, 1);
    });
  });

  s.describe("#notRunTestCount", s => {
    s.test("counts baseline tests that have neither passed nor failed", t => {
      let caseResult = buildCaseResult({
        failedTests: { "adds tax": [new Error("oops")] },
        passedTests: ["has price"],
        baselineTests: ["adds tax", "has price", "rounds tax", "has currency"],
      });

      t.equal(caseResult.notRunTestCount, 2);
    });

    s.test("is zero when the mutation adds more tests", t => {
      let caseResult = buildCaseResult({ passedTests: ["has price", "adds tax"], baselineTests: ["has price"] });
      t.equal(caseResult.notRunTestCount, 0);
    });
  });

  s.test("#failedTestResults returns failed tests with all their errors", t => {
    let caseResult = buildCaseResult({
      failedTests: { "adds tax": [new Error("test failed"), new Error("teardown failed")] },
      passedTests: ["has price"],
    });

    t.same(caseResult.failedTestResults.map(({ node, errors }) => [node.name, errors.map(({ message }) => message)]), [
      ["adds tax", ["test failed", "teardown failed"]],
    ]);
  });

  s.describe("#failedTestGroups", s => {
    s.test("groups tests by error", t => {
      let caseResult = buildCaseResult({
        failedTests: {
          "adds tax": [new TypeError("no price")],
          "adds discount": [new TypeError("no discount")],
          "rounds tax": [new TypeError("no price")],
        },
        passedTests: ["has price"],
      });

      t.same(testNamesByError(caseResult), [
        ["TypeError: no price", ["adds tax", "rounds tax"]],
        ["TypeError: no discount", ["adds discount"]],
      ]);
    });

    s.test("puts all assertion failures into the first group", t => {
      let caseResult = buildCaseResult({
        failedTests: {
          "adds tax": [new TypeError("no price")],
          "adds discount": [assertionError("wrong discount")],
          "rounds tax": [assertionError("wrong tax")],
        },
      });

      t.same(testNamesByError(caseResult), [
        ["AssertionFailedError", ["adds discount", "rounds tax"]],
        ["TypeError: no price", ["adds tax"]],
      ]);
      t.same(caseResult.failedTestGroups.map(({ isAssertionFailure }) => isAssertionFailure), [true, false]);
    });

    s.test("lists a test with several errors under the first one", t => {
      let caseResult = buildCaseResult({
        failedTests: { "adds tax": [new Error("test failed"), new Error("teardown failed")] },
      });

      t.same(testNamesByError(caseResult), [["Error: test failed", ["adds tax"]]]);
    });

    s.test("uses the first line of a multiline error", t => {
      let caseResult = buildCaseResult({ failedTests: { "adds tax": [new Error("no price\nadd it")] } });
      t.same(testNamesByError(caseResult), [["Error: no price", ["adds tax"]]]);
    });
  });

  s.describe("#runtimeErrorGroups", s => {
    s.test("groups titles of errors with the same cause", t => {
      let brokenImport = new SyntaxError("unexpected token");
      let caseResult = buildCaseResult({
        runtimeErrors: [
          { title: "File price.test.js failed to load", error: brokenImport },
          { title: "File cart.test.js failed to load", error: brokenImport },
          { title: "Run stopped", error: new Error("out of memory") },
        ],
      });

      t.same(caseResult.runtimeErrorGroups.map(({ error, titles }) => [error.header, titles]), [
        ["SyntaxError: unexpected token", ["File price.test.js failed to load", "File cart.test.js failed to load"]],
        ["Error: out of memory", ["Run stopped"]],
      ]);
    });

    s.test("separates errors with the same message thrown in different places", t => {
      let caseResult = buildCaseResult({
        runtimeErrors: [
          { title: "File price.test.js failed to load", error: new Error("oops") },
          { title: "File cart.test.js failed to load", error: new Error("oops") },
        ],
      });

      t.same(caseResult.runtimeErrorGroups.map(({ titles }) => titles), [
        ["File price.test.js failed to load"],
        ["File cart.test.js failed to load"],
      ]);
    });
  });

  s.describe("#notLoadedSourceOverrides", s => {
    s.test("returns mutated files that tests didn't load", t => {
      let caseResult = buildCaseResult({
        mutatedFiles: ["/project/price.js", "/project/tax.js"],
        loadedFiles: ["/project/price.js"],
      });

      t.same(caseResult.notLoadedSourceOverrides, ["/project/tax.js"]);
    });
  });
});
