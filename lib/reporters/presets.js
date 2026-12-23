import { FailedTestsReporter } from "#reporters/failed-tests-reporter";
import { ProgressReporter } from "#reporters/progress-reporter";
import { RerunnableLocationsReporter } from "#reporters/rerunnable-locations-reporter";
import { RunErrorsReporter } from "#reporters/run-errors-reporter";
import { SkippedTestsReporter } from "#reporters/skipped-tests-reporter";
import { SummaryReporter } from "#reporters/summary-reporter";

export let progressReporterPreset = [
  ProgressReporter,
  SkippedTestsReporter,
  FailedTestsReporter,
  RunErrorsReporter,
  SummaryReporter,
  RerunnableLocationsReporter,
];
