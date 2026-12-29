import { presentDuration } from "#reporters/presenters/duration";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";

export class SummaryReporter {
  #output;
  #runManifest = null;

  constructor({ output }) {
    this.#output = output;
  }

  onRunStart(runManifest) {
    this.#runManifest = runManifest;
  }

  onRunEnd(runResult) {
    let color = runResult.success ? STATUS_COLORS.passed : STATUS_COLORS.failed;
    let lines = [
      presentTimings(runResult),
      ...presentRunOptions(this.#runManifest),
      this.#output.style(color, presentCounts(runResult)),
    ];

    this.#output.write(`${lines.join("\n")}\n\n`);
  }
}

function presentTimings({ duration, fileLoadDurations }) {
  let totalLoadDuration = Object.values(fileLoadDurations).reduce((total, loadDuration) => total + loadDuration, 0);
  return `Run time: ${presentDuration(duration)}, files took ${presentDuration(totalLoadDuration)} to load`;
}

function presentRunOptions(runManifest) {
  if (runManifest === null) {
    return [];
  }

  let options = [...presentSeed(runManifest), ...presentTagFilters(runManifest)];
  return options.length > 0 ? [options.join(' ')] : [];
}

function presentSeed({ seed }) {
  return seed === null ? [] : [`--seed ${seed}`];
}

function presentTagFilters({ testFiles, testLines, includeTags, excludeTags }) {
  let areTagsUsed = testFiles.some(file => !Object.hasOwn(testLines, file));

  if (!areTagsUsed) {
    return [];
  }

  return [
    ...presentTags('--tags', includeTags),
    ...presentTags('--exclude-tags', excludeTags),
  ];
}

function presentTags(option, tags) {
  return Object.entries(tags).flatMap(([name, values]) => (
    [values].flat().map(value => value === true ? `${option} ${name}` : `${option} ${name}=${value}`)
  ));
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
