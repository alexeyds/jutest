import { presentNumberedList } from "#reporters/presenters/numbered-list";
import { shortenPaths } from "#reporters/presenters/shorten-paths";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";
import { indentText, prefixText } from "#reporters/presenters/text-layout";

let MAX_ASSERTION_FAILURES = 10;
let MAX_OTHER_FAILURES = 3;
let MAX_NEVER_FAILED_TESTS = 10;

export class MutationReporter {
  #context;
  #baselineReporter;

  constructor(context, { baselineReporter }) {
    this.#context = context;
    this.#baselineReporter = baselineReporter;
  }

  async onRunEnd(runResult) {
    if (runResult.hasErrors) {
      this.#reportErrors(runResult);
    } else if (!runResult.baselineRunResult.success) {
      await this.#reportFailedBaseline(runResult);
    } else {
      this.#reportCases(runResult);
    }
  }

  #reportErrors({ errors, files }) {
    if (errors.length > 0) {
      this.#context.output.write(presentNumberedList('Errors', errors.map(error => ({ title: this.#shortenPaths(error) }))));
    }

    for (let { file, errors, cases } of files.filter(({ hasErrors }) => hasErrors)) {
      let caseErrors = cases.flatMap(({ title, errors }) => errors.map(error => `${title}: ${error}`));
      let items = [...errors, ...caseErrors].map((error, index) => prefixText(`${index + 1}) `, this.#shortenPaths(error)));

      this.#writeFileSection(file, [items.join('\n')]);
    }

    this.#writeLine(this.#style('failed', "Mutations were not run"));
  }

  async #reportFailedBaseline({ baselineRunResult }) {
    await this.#baselineReporter.onRunEnd(baselineRunResult);
    this.#writeLine(this.#style('failed', "Mutations were not run: tests fail without them"));
  }

  #reportCases({ files, caseResults, caseResultsWithoutFailedTests }) {
    for (let { file, cases, neverFailedTests } of files) {
      let sections = cases.map(({ caseResult }, index) => prefixText(`${index + 1}) `, this.#presentCase(caseResult)));

      if (neverFailedTests.length > 0) {
        sections.push(presentTests("Never failed:", neverFailedTests, { limit: MAX_NEVER_FAILED_TESTS }));
      }

      this.#writeFileSection(file, sections);
    }

    this.#writeLine(this.#presentSummary({ caseResults, caseResultsWithoutFailedTests }));
  }

  #presentCase(caseResult) {
    let { title, failedTestGroups, runtimeErrorGroups, notLoadedSourceOverrides } = caseResult;
    let details = failedTestGroups.map(group => this.#presentFailedTestGroup(group));

    if (runtimeErrorGroups.length > 0) {
      let groups = runtimeErrorGroups.map(group => this.#presentRuntimeErrorGroup(group));
      details.push(`Errors outside of tests:\n${indentText(groups.join('\n'), 2)}`);
    }

    if (notLoadedSourceOverrides.length > 0) {
      let files = notLoadedSourceOverrides.map(file => this.#shortenPaths(file));
      details.push(this.#style('skipped', `Never loaded: ${files.join(', ')}`));
    }

    return [`${title}: ${this.#presentCaseOutcome(caseResult)}`, ...details].join('\n');
  }

  #presentCaseOutcome({ hasFailedTests, testCounts: { total, failed, passed } }) {
    return hasFailedTests
      ? this.#style('passed', `${failed}/${total} tests failed`)
      : this.#style('failed', `NO TESTS FAILED, ${passed}/${total} passed`);
  }

  #presentFailedTestGroup({ error, isAssertionFailure, tests }) {
    return presentTests(this.#shortenPaths(error), tests, {
      limit: isAssertionFailure ? MAX_ASSERTION_FAILURES : MAX_OTHER_FAILURES,
    });
  }

  #presentRuntimeErrorGroup({ error, titles }) {
    return presentList(this.#shortenPaths(error), titles.map(title => `- ${this.#shortenPaths(title)}`));
  }

  #presentSummary({ caseResults, caseResultsWithoutFailedTests }) {
    let counts = `Total: ${caseResults.length}, No tests failed: ${caseResultsWithoutFailedTests.length}`;
    let items = caseResultsWithoutFailedTests.map(({ file, title }) => `- ${this.#shortenPaths(file)}: ${title}`);

    return this.#style(items.length === 0 ? 'passed' : 'failed', presentList(counts, items));
  }

  #writeFileSection(file, sections) {
    this.#writeLine([this.#shortenPaths(file), ...sections.map(section => indentText(section, 2))].join('\n\n'));
  }

  #writeLine(text) {
    this.#context.output.write(`${text}\n\n`);
  }

  #shortenPaths(text) {
    return shortenPaths(text, this.#context);
  }

  #style(status, text) {
    return this.#context.output.style(STATUS_COLORS[status], text);
  }
}

function presentTests(heading, tests, { limit }) {
  let items = tests.slice(0, limit).map(({ fullName }) => `- ${fullName}`);
  let hiddenCount = tests.length - items.length;

  if (hiddenCount > 0) {
    items.push(`(...${hiddenCount} more ${hiddenCount === 1 ? 'test' : 'tests'})`);
  }

  return presentList(heading, items);
}

function presentList(heading, items) {
  return [heading, ...items.map(item => indentText(item, 2))].join('\n');
}
