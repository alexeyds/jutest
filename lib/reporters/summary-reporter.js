import { presentDuration } from "#reporters/presenters/duration";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";

export class SummaryReporter {
  #output;
  #runManifest;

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
      ...presentTagFilters(this.#runManifest),
      ...presentSeed(this.#runManifest),
      this.#output.style(color, presentCounts(runResult)),
    ];

    this.#output.write(`${lines.join("\n")}\n\n`);
  }
}

function presentTimings({ duration, fileLoadDurations }) {
  let totalLoadDuration = Object.values(fileLoadDurations).reduce((total, loadDuration) => total + loadDuration, 0);
  return `Run time: ${presentDuration(duration)}, files took ${presentDuration(totalLoadDuration)} to load`;
}

function presentTagFilters({ testFiles, testLines, includeTags, excludeTags }) {
  let areTagsUsed = testFiles.some(file => !Object.hasOwn(testLines, file));

  if (!areTagsUsed) {
    return [];
  }

  return [
    ...presentTags('Only running tags', includeTags),
    ...presentTags('Excluding tags', excludeTags),
  ];
}

function presentTags(title, tags) {
  let presentedTags = Object.entries(tags).flatMap(([name, values]) => (
    [values].flat().map(value => value === true ? name : `${name}=${value}`)
  ));

  return presentedTags.length > 0 ? [`${title}: ${presentedTags.join(', ')}`] : [];
}

function presentSeed({ seed }) {
  return seed === null ? [] : [`Randomized with seed ${seed}`];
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
