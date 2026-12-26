import { jutest } from "jutest-stable";
import * as reporters from "jutest/reporters";

jutest.describe("jutest/reporters", s => {
  s.test("exports reporters and their presets", t => {
    let { reporterPresets, ...reporterClasses } = reporters;

    t.same(Object.keys(reporterClasses).sort(), [
      'FailedTestsReporter',
      'ProgressReporter',
      'RerunnableLocationsReporter',
      'RunErrorsReporter',
      'SkippedTestsReporter',
      'SummaryReporter',
    ]);
    t.same(new Set(reporterPresets.progressReporterPreset), new Set(Object.values(reporterClasses)));
  });
});
