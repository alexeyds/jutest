import { presentDuration } from "#reporters/presenters/duration";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";

export class SummaryReporter {
  #output;
  #seed = null;

  constructor({ output }) {
    this.#output = output;
  }

  onRunStart({ seed }) {
    this.#seed = seed;
  }

  onRunEnd(runResult) {
    let color = runResult.success ? STATUS_COLORS.passed : STATUS_COLORS.failed;
    let lines = [
      presentTimings(runResult),
      ...this.#seed === null ? [] : [`Randomized with seed ${this.#seed}`],
      this.#output.style(color, presentCounts(runResult)),
    ];

    this.#output.write(`${lines.join("\n")}\n\n`);
  }
}

function presentTimings({ duration, fileLoadDurations }) {
  let totalLoadDuration = Object.values(fileLoadDurations).reduce((total, loadDuration) => total + loadDuration, 0);
  return `Run time: ${presentDuration(duration)}, files took ${presentDuration(totalLoadDuration)} to load`;
}

function presentCounts({ testCounts, errors }) {
  let counts = [`Total: ${presentTotal(testCounts)}`, `Failed: ${testCounts.failed}`];

  if (testCounts.skipped > 0) {
    counts.push(`Skipped: ${testCounts.skipped}`);
  }

  if (errors.length > 0) {
    counts.push(`Errors: ${errors.length}`);
  }

  return counts.join(", ");
}

function presentTotal({ total, notRun }) {
  return notRun > 0 ? `${total - notRun} of ${total}` : total;
}
