import { ProgressReporter } from "#reporters/progress-reporter";
import { SummaryReporter } from "#reporters/summary-reporter";

export let progressReporterPreset = [
  ProgressReporter,
  SummaryReporter,
];
