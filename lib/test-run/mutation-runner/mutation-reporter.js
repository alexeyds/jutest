import { presentError } from "#reporters/presenters/error";
import { presentRerunCommand } from "#reporters/presenters/rerun-command";
import { shortenPaths } from "#reporters/presenters/shorten-paths";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";
import { indentText, prefixText } from "#reporters/presenters/text-layout";

let MAX_ASSERTION_FAILURES = 10;
let MAX_OTHER_FAILURES = 3;
let MAX_RUNTIME_ERRORS = 3;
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
      await this.#reportCases(runResult);
    }
  }

  #reportErrors({ errors }) {
    this.#writeLine(presentList("Invalid mutations:", errors.map(error => this.#presentError(error))));
    this.#writeLine(this.#style('failed', "Mutations were not run"));
  }

  #presentError({ file, lineNumber, caseTitle, message }) {
    let location = [file, lineNumber].filter(part => part !== null).join(':');
    let reason = caseTitle === null ? message : `${caseTitle}: ${message}`;
    let lines = location === '' ? [reason] : [location, reason];

    return prefixText('- ', lines.map(line => this.#shortenPaths(line)).join('\n'));
  }

  async #reportFailedBaseline({ baselineRunResult }) {
    await this.#baselineReporter.onRunEnd(baselineRunResult);
    this.#writeLine(this.#style('failed', "Mutations were not run: tests fail without them"));
  }

  async #reportCases({ files, caseResults, caseResultsWithoutFailedTests }) {
    for (let { file, caseResults, areAllCasesRun, neverFailedTests } of files) {
      let sections = await Promise.all(caseResults.map(caseResult => this.#presentCase(caseResult)));

      if (areAllCasesRun && neverFailedTests.length > 0) {
        sections.push(presentTests("Never failed:", neverFailedTests, { limit: MAX_NEVER_FAILED_TESTS }));
      }

      this.#writeFileSection(file, sections);
    }

    this.#writeLine(this.#presentSummary({ caseResults, caseResultsWithoutFailedTests }));
  }

  async #presentCase(caseResult) {
    let { title, lineNumber, failedTestGroups, runtimeErrorGroups, notLoadedSourceOverrides, sourceOverrides } = caseResult;
    let details = failedTestGroups.map(group => this.#presentFailedTestGroup(group));

    if (runtimeErrorGroups.length > 0) {
      details.push(await this.#presentRuntimeErrorGroups(runtimeErrorGroups, { sourceOverrides }));
    }

    if (notLoadedSourceOverrides.length > 0) {
      let files = notLoadedSourceOverrides.map(file => this.#shortenPaths(file));
      details.push(this.#style('skipped', `Never loaded: ${files.join(', ')}`));
    }

    let status = this.#presentCaseStatus(caseResult);
    let sections = details.length > 0 ? [status, '', ...details] : [status];

    return presentList(`:${lineNumber} ${title}`, sections);
  }

  #presentCaseStatus({ hasFailedTests, baselineTestCount, notRunTestCount, testCounts }) {
    let status = hasFailedTests ? 'Noticed' : 'NOT NOTICED';
    let counts = [`${testCounts.failed}/${baselineTestCount} tests failed`];

    if (notRunTestCount > 0) {
      counts.push(`${notRunTestCount} couldn't run`);
    }

    return this.#style(hasFailedTests ? 'passed' : 'failed', `${status}: ${counts.join(', ')}`);
  }

  #presentFailedTestGroup({ error, isAssertionFailure, tests }) {
    return presentTests(this.#shortenPaths(error), tests, {
      limit: isAssertionFailure ? MAX_ASSERTION_FAILURES : MAX_OTHER_FAILURES,
    });
  }

  async #presentRuntimeErrorGroups(groups, { sourceOverrides }) {
    let visibleGroups = groups.slice(0, MAX_RUNTIME_ERRORS);
    let items = await Promise.all(visibleGroups.map(group => this.#presentRuntimeErrorGroup(group, { sourceOverrides })));
    let hiddenCount = groups.length - visibleGroups.length;

    if (hiddenCount > 0) {
      items.push(presentHiddenCount(hiddenCount, 'error'));
    }

    return `Errors outside of tests:\n${indentText(items.join('\n\n'), 2)}`;
  }

  async #presentRuntimeErrorGroup({ error, titles }, { sourceOverrides }) {
    let lines = titles.map(title => prefixText('- ', this.#shortenPaths(title)));

    if (error) {
      lines.push(indentText(await presentError(error, { ...this.#context, sourceOverrides }), 2));
    }

    return lines.join('\n');
  }

  #presentSummary({ caseResults, caseResultsWithoutFailedTests }) {
    let counts = `Total: ${caseResults.length}, Not noticed: ${caseResultsWithoutFailedTests.length}`;
    let casesByFile = Map.groupBy(caseResultsWithoutFailedTests, ({ file }) => file);
    let commands = [...casesByFile].map(([file, cases]) => this.#presentRerunCommand(file, cases));

    return [
      this.#style(commands.length === 0 ? 'passed' : 'failed', counts),
      ...(commands.length > 0 ? ['', ...commands] : []),
    ].join('\n');
  }

  #presentRerunCommand(file, caseResults) {
    let lines = caseResults.map(({ lineNumber }) => lineNumber);
    return presentRerunCommand({ file, lines, comment: `${caseResults.length} not noticed` }, this.#context);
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
    items.push(presentHiddenCount(hiddenCount, 'test'));
  }

  return presentList(heading, items);
}

function presentHiddenCount(count, noun) {
  return `(...${count} more ${count === 1 ? noun : `${noun}s`})`;
}

function presentList(heading, items) {
  return [heading, ...items.map(item => indentText(item, 2))].join('\n');
}
