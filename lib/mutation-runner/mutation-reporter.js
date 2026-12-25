import { FailedTestsReporter } from "#reporters/failed-tests-reporter";
import { RunErrorsReporter } from "#reporters/run-errors-reporter";
import { presentError } from "#reporters/presenters/error";
import { presentNumberedList } from "#reporters/presenters/numbered-list";
import { shortenPaths } from "#reporters/presenters/shorten-paths";
import { STATUS_COLORS } from "#reporters/presenters/status-colors";
import { indentText } from "#reporters/presenters/text-layout";
import { TestNodeResult } from "#runtime/test-node-result";

export class MutationReporter {
  #context;

  constructor(context) {
    this.#context = context;
  }

  onValidationError({ message }) {
    let text = message.split('\n').map(line => this.#shortenPaths(line)).join('\n');
    this.#write(this.#style('failed', text));
  }

  async onRunEnd({ success, baselineRunResult, mutationCaseResults }) {
    if (!baselineRunResult.success) {
      await this.#reportFailedBaseline(baselineRunResult);
      return;
    }

    let items = await Promise.all(mutationCaseResults.map(async caseResult => ({
      title: this.#presentCaseTitle(caseResult),
      details: await this.#presentCaseDetails(caseResult),
    })));

    this.#context.output.write(presentNumberedList('Mutations', items));
    this.#write(this.#style(success ? 'passed' : 'failed', presentCounts(mutationCaseResults)));
  }

  async #reportFailedBaseline(baselineRunResult) {
    for (let Reporter of [FailedTestsReporter, RunErrorsReporter]) {
      await new Reporter(this.#context).onRunEnd(baselineRunResult);
    }

    this.#write(this.#style('failed', "Mutations were not run: tests should pass without them first"));
  }

  #presentCaseTitle({ case: { title }, success }) {
    return `${title}: ${success ? this.#style('passed', 'verified') : this.#style('failed', 'not verified')}`;
  }

  async #presentCaseDetails({ runResult, unloadedFiles, listedTests }) {
    let sections = await Promise.all([
      ...runResult.errors.map(error => this.#presentRunError(error)),
      ...unloadedFiles.map(file => `Mutated file ${this.#shortenPaths(file)} was never loaded`),
      ...listedTests.flatMap(listedTest => this.#presentListedTest(listedTest)),
    ]);

    return sections.join('\n\n');
  }

  async #presentRunError({ title, error }) {
    return this.#presentWithErrors(this.#shortenPaths(title), error ? [error] : []);
  }

  #presentListedTest({ file, name, results }) {
    let shortFile = this.#shortenPaths(file);

    if (results.length === 0) {
      return [name === null ? `${shortFile}: no tests ran` : `${name}: not found in ${shortFile} or did not run`];
    }

    if (name !== null) {
      return results.map(result => this.#presentTestResult(result));
    }

    let failedResults = results.filter(TestNodeResult.isFailed);
    return failedResults.length > 0 ? failedResults.map(result => this.#presentTestResult(result)) : [`${shortFile}: no tests failed`];
  }

  async #presentTestResult(result) {
    let { node, errors } = result;

    if (TestNodeResult.isFailed(result)) {
      return this.#presentWithErrors(`${node.fullName}: failed as expected`, errors);
    } else if (TestNodeResult.isSkipped(result)) {
      return `${node.fullName}: skipped`;
    } else {
      return `${node.fullName}: still passes`;
    }
  }

  async #presentWithErrors(title, errors) {
    let errorTexts = await Promise.all(errors.map(error => presentError(error, this.#context)));
    return [title, ...errorTexts.map(text => indentText(text, 2))].join('\n\n');
  }

  #shortenPaths(text) {
    return shortenPaths(text, this.#context);
  }

  #style(status, text) {
    return this.#context.output.style(STATUS_COLORS[status], text);
  }

  #write(text) {
    this.#context.output.write(`${text}\n\n`);
  }
}

function presentCounts(mutationCaseResults) {
  let verifiedCount = mutationCaseResults.filter(({ success }) => success).length;
  return `Total: ${mutationCaseResults.length}, Not verified: ${mutationCaseResults.length - verifiedCount}`;
}
