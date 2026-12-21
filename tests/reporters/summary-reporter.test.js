import { jutest } from "jutest";
import { SummaryReporter } from "#reporters/summary-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

function reportSummary(runResult) {
  let output = new OutputMock();

  new SummaryReporter({ output }).onRunEnd({
    success: true,
    duration: 0,
    testCounts: { total: 0, passed: 0, failed: 0, skipped: 0 },
    errors: [],
    fileLoadDurations: {},
    ...runResult,
  });

  return output.text;
}

jutest.describe("SummaryReporter", s => {
  s.describe("#onRunEnd", s => {
    s.test("writes timings and test counts", t => {
      let text = reportSummary({
        duration: 1500,
        testCounts: { total: 3, passed: 3, failed: 0, skipped: 0 },
        fileLoadDurations: { 'first.test.js': 200, 'second.test.js': 50 },
      });

      t.equal(text, "\nRun time: 1.50s, files took 0.25s to load\n<green>Total: 3, Failed: 0</green>\n");
    });

    s.test("uses failure color for unsuccessful runs", t => {
      let text = reportSummary({ success: false, testCounts: { total: 2, passed: 1, failed: 1, skipped: 0 } });
      t.includes(text, "<red>Total: 2, Failed: 1</red>");
    });

    s.test("includes skipped tests if there are any", t => {
      let text = reportSummary({ testCounts: { total: 2, passed: 1, failed: 0, skipped: 1 } });
      t.includes(text, "<green>Total: 2, Failed: 0, Skipped: 1</green>");
    });

    s.test("includes errors if there are any", t => {
      let text = reportSummary({ success: false, errors: [{ title: "File failed to load", error: null }] });
      t.includes(text, "<red>Total: 0, Failed: 0, Errors: 1</red>");
    });
  });
});
