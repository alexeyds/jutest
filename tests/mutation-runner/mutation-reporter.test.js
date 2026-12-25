import { jutest } from "jutest";
import { MutationReporter } from "#mutation-runner/mutation-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

let file = '/project/price.test.js';
let successfulRun = { success: true, testResults: {}, errors: [] };

function buildError(message) {
  return { message, header: message, stack: null, assertionFailure: null };
}

function testResult({ name, status, errors=[] }) {
  return { node: { id: name, fullName: name }, status, errors: errors.map(buildError) };
}

function caseResult({ title="no tax", success=false, errors=[], unloadedFiles=[], listedTests=[] }={}) {
  return { case: { title }, success, runResult: { errors }, unloadedFiles, listedTests };
}

async function report(callback) {
  let output = new OutputMock();
  await callback(new MutationReporter({ output, rootDir: '/project' }));

  return output.text;
}

function reportCases(mutationCaseResults, { success=false }={}) {
  return report(reporter => reporter.onRunEnd({ success, baselineRunResult: successfulRun, mutationCaseResults }));
}

jutest.describe("MutationReporter", s => {
  s.describe("#onValidationError", s => {
    s.test("writes error message with shortened paths", async t => {
      let error = new Error("Invalid:\n- Can't read /project/a.js\n- Can't read /project/b.js");
      let text = await report(reporter => reporter.onValidationError(error));

      t.includes(text, "Can't read ./a.js");
      t.includes(text, "Can't read ./b.js");
    });
  });

  s.describe("#onRunEnd", s => {
    s.test("writes failures and errors of the baseline", async t => {
      let failedTest = testResult({ name: "adds tax", status: 'failed', errors: ["wrong tax"] });
      let baselineRunResult = {
        success: false,
        testResults: { [failedTest.node.id]: failedTest },
        errors: [{ title: "Run stopped", error: null }],
      };
      let text = await report(reporter => reporter.onRunEnd({ success: false, baselineRunResult, mutationCaseResults: [] }));

      t.includes(text, "adds tax");
      t.includes(text, "wrong tax");
      t.includes(text, "Run stopped");
      t.includes(text, "Mutations were not run");
      t.excludes(text, "Total:");
    });

    s.test("writes failures of verified cases", async t => {
      let results = [testResult({ name: "adds tax", status: 'failed', errors: ["wrong tax"] })];
      let text = await reportCases([caseResult({
        success: true,
        listedTests: [{ file, name: "adds tax", results }],
      })], { success: true });

      t.includes(text, "no tax: verified");
      t.includes(text, "adds tax: failed as expected");
      t.includes(text, "wrong tax");
      t.includes(text, "Total: 1, Not verified: 0");
    });

    s.test("writes listed tests that did not fail", async t => {
      let text = await reportCases([caseResult({
        listedTests: [
          { file, name: "first", results: [testResult({ name: "first", status: 'passed' })] },
          { file, name: "second", results: [testResult({ name: "second", status: 'skipped' })] },
          { file, name: "third", results: [] },
        ],
      })]);

      t.includes(text, "no tax: not verified");
      t.includes(text, "first: still passes");
      t.includes(text, "second: skipped");
      t.includes(text, "third: not found in ./price.test.js or did not run");
      t.includes(text, "Total: 1, Not verified: 1");
    });

    s.test("only writes failed tests of files without test names", async t => {
      let text = await reportCases([caseResult({
        listedTests: [{
          file,
          name: null,
          results: [testResult({ name: "first", status: 'passed' }), testResult({ name: "second", status: 'failed' })],
        }],
      })]);

      t.includes(text, "second: failed as expected");
      t.excludes(text, "first");
    });

    s.test("writes files without test names where nothing failed", async t => {
      let text = await reportCases([caseResult({
        listedTests: [
          { file, name: null, results: [testResult({ name: "first", status: 'passed' })] },
          { file: '/project/empty.test.js', name: null, results: [] },
        ],
      })]);

      t.includes(text, "./price.test.js: no tests failed");
      t.includes(text, "./empty.test.js: no tests ran");
    });

    s.test("writes run errors and files that were never loaded", async t => {
      let text = await reportCases([caseResult({
        errors: [{ title: "File /project/price.test.js failed to load", error: buildError("syntax error") }],
        unloadedFiles: ['/project/price.js'],
      })]);

      t.includes(text, "File ./price.test.js failed to load");
      t.includes(text, "syntax error");
      t.includes(text, "Mutated file ./price.js was never loaded");
    });
  });
});
