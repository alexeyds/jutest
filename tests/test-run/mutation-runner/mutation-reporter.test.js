import { jutest } from "jutest-stable";
import { MutationReporter } from "#test-run/mutation-runner/mutation-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

let file = '/project/price.test.js';
let successfulRun = { success: true, testResults: {}, errors: [] };

function buildError(message) {
  return { message, header: message, stack: null, assertionFailure: null };
}

function testResult({ name, status, errors=[] }) {
  return { node: { id: name, fullName: name }, status, errors: errors.map(buildError) };
}

function testFile({ listedTests, results=listedTests.flatMap(test => test.results) }) {
  return { file, results, listedTests };
}

function caseResult({ title="no tax", success=false, errors=[], mutatedFiles=[], testFiles=[] }={}) {
  return { case: { title }, success, runResult: { errors }, mutatedFiles, testFiles };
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
        testFiles: [testFile({ listedTests: [{ name: "adds tax", results, hasFailed: true }] })],
      })], { success: true });

      t.includes(text, "no tax: verified");
      t.includes(text, "adds tax: failed as expected");
      t.includes(text, "wrong tax");
      t.includes(text, "Total: 1, Not verified: 0");
    });

    s.test("writes listed tests that did not fail", async t => {
      let listedTests = [
        { name: "first", results: [testResult({ name: "first", status: 'passed' })], hasFailed: false },
        { name: "second", results: [testResult({ name: "second", status: 'skipped' })], hasFailed: false },
        { name: "third", results: [], hasFailed: false },
      ];
      let text = await reportCases([caseResult({ testFiles: [testFile({ listedTests })] })]);

      t.includes(text, "no tax: not verified");
      t.includes(text, "first: still passes");
      t.includes(text, "second: skipped");
      t.includes(text, "third: did not run");
      t.includes(text, "Total: 1, Not verified: 1");
    });

    s.test("writes whether mutated files were loaded", async t => {
      let text = await reportCases([caseResult({
        mutatedFiles: [{ file: '/project/price.js', isLoaded: true }, { file: '/project/tax.js', isLoaded: false }],
      })]);

      t.includes(text, "Mutate: ./price.js (applied)");
      t.includes(text, "Mutate: ./tax.js (never loaded)");
    });

    s.test("only writes counts for tests that are not listed", async t => {
      let first = testResult({ name: "first", status: 'failed' });
      let second = testResult({ name: "second", status: 'passed' });
      let notListed = testResult({ name: "not listed", status: 'failed', errors: ["wrong discount"] });
      let text = await reportCases([caseResult({
        testFiles: [testFile({
          results: [first, second, notListed],
          listedTests: [
            { name: "first", results: [first], hasFailed: true },
            { name: "second", results: [second], hasFailed: false },
          ],
        })],
      })]);

      t.includes(text, "Test: ./price.test.js");
      t.includes(text, "1 of 2 listed tests failed");
      t.includes(text, "2 of 3 in total");
      t.excludes(text, "not listed");
      t.excludes(text, "wrong discount");
    });

    s.test("writes test files where nothing ran", async t => {
      let listedTests = [{ name: "first", results: [], hasFailed: false }];
      let text = await reportCases([caseResult({ testFiles: [testFile({ listedTests })] })]);

      t.includes(text, "./price.test.js (no tests ran)");
    });

    s.test("writes run errors", async t => {
      let text = await reportCases([caseResult({
        errors: [
          { title: "File /project/price.test.js failed to load", error: buildError("syntax error") },
          { title: "Run stopped", error: null },
        ],
      })]);

      t.includes(text, "Errors:");
      t.includes(text, "File ./price.test.js failed to load");
      t.includes(text, "syntax error");
      t.includes(text, "Run stopped");
    });

    s.test("doesn't write errors block when run had no errors", async t => {
      t.excludes(await reportCases([caseResult()]), "Errors:");
    });
  });
});
