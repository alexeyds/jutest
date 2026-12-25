import { jutest } from "jutest";
import { SummaryReporter } from "#reporters/summary-reporter";
import { OutputMock } from "#tests/support/output-mock.js";

function reportSummary(runResult, { seed=null }={}) {
  let output = new OutputMock();

  let reporter = new SummaryReporter({ output });

  reporter.onRunStart({ seed });
  reporter.onRunEnd({
    success: true,
    duration: 0,
    testCounts: { total: 0, passed: 0, failed: 0, skipped: 0, notRun: 0 },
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
        testCounts: { total: 3, passed: 3, failed: 0, skipped: 0, notRun: 0 },
        fileLoadDurations: { 'first.test.js': 200, 'second.test.js': 50 },
      });

      t.includes(text, "Run time: 1.50s");
      t.includes(text, "files took 0.25s to load");
      t.includes(text, "Total: 3, Failed: 0");
      t.excludes(text, "Skipped");
      t.excludes(text, "Errors");
    });

    s.test("includes number of failed tests", t => {
      let text = reportSummary({ success: false, testCounts: { total: 2, passed: 1, failed: 1, skipped: 0, notRun: 0 } });
      t.includes(text, "Total: 2, Failed: 1");
    });

    s.test("includes skipped tests if there are any", t => {
      let text = reportSummary({ testCounts: { total: 2, passed: 1, failed: 0, skipped: 1, notRun: 0 } });
      t.includes(text, "Total: 2, Failed: 0, Skipped: 1");
    });

    s.test("shows how many tests ran if some of them did not", t => {
      let text = reportSummary({ success: false, testCounts: { total: 5, passed: 1, failed: 1, skipped: 1, notRun: 2 } });
      t.includes(text, "Total: 3 of 5, Failed: 1, Skipped: 1");
    });

    s.test("includes seed of randomized runs", t => {
      t.includes(reportSummary({}, { seed: 0 }), "Randomized with seed 0\n");
      t.excludes(reportSummary({}, { seed: null }), "seed");
    });

    s.test("includes errors if there are any", t => {
      let text = reportSummary({ success: false, errors: [{ title: "File failed to load", error: null }] });
      t.includes(text, "Total: 0, Failed: 0, Errors: 1");
    });
  });
});
