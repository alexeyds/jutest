import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationFileResult } from "#test-run/mutation-runner/mutation-run-result/index";

function buildFileResult(caseResults) {
  return Object.assign(new MutationFileResult({ file: "price.txt" }), { caseResults });
}

function buildCaseResult({ failed=[], passed=[], skipped=[] }={}) {
  let nodeResults = [
    ...failed.map(name => TestNodeResult.failed(buildTestNode(name), { duration: 1 })),
    ...passed.map(name => TestNodeResult.passed(buildTestNode(name), { duration: 1 })),
    ...skipped.map(name => TestNodeResult.skipped(buildTestNode(name))),
  ];

  return { runResult: { testResults: Object.fromEntries(nodeResults.map(result => [result.node.id, result])) } };
}

function buildTestNode(name) {
  return { id: `price.test.js#${name}`, name };
}

function neverFailedTestNames({ neverFailedTests }) {
  return neverFailedTests.map(({ name }) => name);
}

jutest("MutationFileResult", s => {
  s.describe("#areAllCasesRun", s => {
    s.test("is false if the file has more cases", t => {
      t.equal(buildFileResult([{ fileCaseCount: 2 }, { fileCaseCount: 2 }]).areAllCasesRun, true);
      t.equal(buildFileResult([{ fileCaseCount: 2 }]).areAllCasesRun, false);
    });
  });

  s.describe("#neverFailedTests", s => {
    s.test("returns tests that passed in all cases", t => {
      let fileResult = buildFileResult([
        buildCaseResult({ failed: ["adds tax"], passed: ["has price", "rounds"] }),
        buildCaseResult({ failed: ["has price"], passed: ["adds tax", "rounds"] }),
      ]);

      t.same(neverFailedTestNames(fileResult), ["rounds"]);
    });

    s.test("doesn't include skipped tests", t => {
      let caseResult = buildCaseResult({ passed: ["adds tax"], skipped: ["rounds"] });
      t.same(neverFailedTestNames(buildFileResult([caseResult])), ["adds tax"]);
    });
  });
});
