import { jutest } from "jutest-stable";
import { FailedTestsReporter } from "#reporters/failed-tests-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

function testResult({ name, status='failed', errors=[] }) {
  return {
    node: { id: name, fullName: name },
    status,
    errors: errors.map(message => ({ message, header: message, stack: null, assertionFailure: null })),
  };
}

async function reportResults(testResults) {
  let output = new OutputMock();
  let reporter = new FailedTestsReporter({ output, rootDir: '/project' });

  await reporter.onRunEnd({ testResults: Object.fromEntries(testResults.map(result => [result.node.id, result])) });

  return output.text;
}

jutest.describe("FailedTestsReporter", s => {
  s.describe("#onRunEnd", s => {
    s.test("writes nothing if there are no failed tests", async t => {
      let text = await reportResults([
        testResult({ name: "passed test", status: 'passed' }),
        testResult({ name: "skipped test", status: 'skipped' }),
      ]);

      t.equal(text, "");
    });

    s.test("writes numbered details of failed tests", async t => {
      let text = await reportResults([
        testResult({ name: "first test", errors: ["first error"] }),
        testResult({ name: "passed test", status: 'passed' }),
        testResult({ name: "second test", errors: ["second error"] }),
      ]);

      t.includes(text, "Failures");
      t.includes(text, "1) first test");
      t.includes(text, "first error");
      t.includes(text, "2) second test");
      t.includes(text, "second error");
      t.excludes(text, "passed test");
    });

    s.test("numbers errors of tests with multiple errors", async t => {
      let text = await reportResults([testResult({ name: "my test", errors: ["body error", "teardown error"] })]);

      t.includes(text, "1) my test");
      t.includes(text, "1.1) body error");
      t.includes(text, "1.2) teardown error");
    });
  });
});
