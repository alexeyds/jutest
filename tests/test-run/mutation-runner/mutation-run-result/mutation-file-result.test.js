import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { MutationFileResult } from "#test-run/mutation-runner/mutation-run-result/index";

function buildFileResult({ errors=[], cases=[] }={}) {
  return Object.assign(new MutationFileResult({ file: "price.txt" }), { errors, cases });
}

function buildCase({ title="no tax", errors=[], caseResult=null }={}) {
  return { title, errors, caseResult };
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
  s.describe("#hasErrors", s => {
    s.test("is false without errors", t => {
      t.equal(buildFileResult({ cases: [buildCase()] }).hasErrors, false);
    });

    s.test("is true if the file has errors", t => {
      t.equal(buildFileResult({ errors: ["Invalid syntax"] }).hasErrors, true);
    });

    s.test("is true if any case has errors", t => {
      let cases = [buildCase(), buildCase({ errors: ["search text was not found"] })];
      t.equal(buildFileResult({ cases }).hasErrors, true);
    });
  });

  s.describe("#neverFailedTests", s => {
    s.test("returns tests that passed in all cases", t => {
      let fileResult = buildFileResult({
        cases: [
          buildCase({ caseResult: buildCaseResult({ failed: ["adds tax"], passed: ["has price", "rounds"] }) }),
          buildCase({ caseResult: buildCaseResult({ failed: ["has price"], passed: ["adds tax", "rounds"] }) }),
        ],
      });

      t.same(neverFailedTestNames(fileResult), ["rounds"]);
    });

    s.test("doesn't include skipped tests", t => {
      let caseResult = buildCaseResult({ passed: ["adds tax"], skipped: ["rounds"] });
      t.same(neverFailedTestNames(buildFileResult({ cases: [buildCase({ caseResult })] })), ["adds tax"]);
    });

    s.test("is empty if cases were not run", t => {
      t.same(neverFailedTestNames(buildFileResult({ cases: [buildCase({ caseResult: null })] })), []);
    });
  });
});
