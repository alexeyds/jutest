import { jutest } from "jutest";
import { SkippedTestsReporter } from "#reporters/skipped-tests-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

function testResult({ name, status='skipped', location=null }) {
  return { node: { id: name, fullName: name, location }, status, errors: [] };
}

function reportResults(testResults) {
  let output = new OutputMock();
  let reporter = new SkippedTestsReporter({ output, rootDir: '/project' });

  reporter.onRunEnd({ testResults: Object.fromEntries(testResults.map(result => [result.node.id, result])) });

  return output.text;
}

jutest.describe("SkippedTestsReporter", s => {
  s.describe("#onRunEnd", s => {
    s.test("writes nothing if there are no skipped tests", t => {
      let text = reportResults([
        testResult({ name: "passed test", status: 'passed' }),
        testResult({ name: "failed test", status: 'failed' }),
      ]);

      t.equal(text, "");
    });

    s.test("writes names and locations of skipped tests", t => {
      let text = reportResults([
        testResult({ name: "passed test", status: 'passed' }),
        testResult({ name: "first test", location: { file: '/project/user.test.js', line: 12, column: 5 } }),
        testResult({ name: "second test" }),
      ]);

      t.equal(text, [
        "",
        "Skipped:",
        "",
        "",
        "  1) first test",
        "",
        "     <cyan>at ./user.test.js:12</cyan>",
        "",
        "  2) second test",
        "",
      ].join('\n'));
    });
  });
});
