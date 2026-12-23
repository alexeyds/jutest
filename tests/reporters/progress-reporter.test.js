import { jutest } from "jutest";
import { ProgressReporter } from "#reporters/progress-reporter";
import { TestNode } from "#runtime/test-tree/index";
import { OutputMock } from "#tests/support/output-mock.js";

let testNode = { type: TestNode.Types.test };

jutest.describe("ProgressReporter", s => {
  s.setup(() => {
    let output = new OutputMock();
    return { output, reporter: new ProgressReporter({ output }) };
  });

  s.describe("#onTestNodeEnd", s => {
    s.test("writes colored symbol for each test status", (t, { output, reporter }) => {
      reporter.onTestNodeEnd({ node: testNode, status: 'passed' });
      reporter.onTestNodeEnd({ node: testNode, status: 'failed' });
      reporter.onTestNodeEnd({ node: testNode, status: 'skipped' });

      t.equal(output.text, "<green>.</green><red>F</red><yellow>*</yellow>");
    });

    s.test("ignores files and suites", (t, { output, reporter }) => {
      reporter.onTestNodeEnd({ node: { type: TestNode.Types.file }, status: 'passed' });
      reporter.onTestNodeEnd({ node: { type: TestNode.Types.suite }, status: 'failed' });

      t.equal(output.text, "");
    });
  });

  s.describe("#onRunEnd", s => {
    s.test("ends progress line with a blank line", (t, { output, reporter }) => {
      reporter.onRunEnd({ testCounts: { total: 1, notRun: 0 } });
      t.equal(output.text, "\n\n");
    });

    s.test("writes nothing if there were no tests", (t, { output, reporter }) => {
      reporter.onRunEnd({ testCounts: { total: 0, notRun: 0 } });
      t.equal(output.text, "");
    });

    s.test("writes nothing if none of the tests ran", (t, { output, reporter }) => {
      reporter.onRunEnd({ testCounts: { total: 2, notRun: 2 } });
      t.equal(output.text, "");
    });
  });
});
