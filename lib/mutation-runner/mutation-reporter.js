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

  async #presentCaseDetails({ runResult, mutatedFiles, testFiles }) {
    let blocks = [
      mutatedFiles.map(mutatedFile => this.#presentMutatedFile(mutatedFile)).join('\n'),
      await this.#presentRunErrors(runResult.errors),
      ...await Promise.all(testFiles.map(testFile => this.#presentTestFile(testFile))),
    ];

    return blocks.filter(block => block !== '').join('\n\n');
  }

  #presentMutatedFile({ file, isLoaded }) {
    return `Mutate: ${this.#shortenPaths(file)} (${isLoaded ? 'applied' : 'never loaded'})`;
  }

  async #presentRunErrors(runErrors) {
    if (runErrors.length === 0) {
      return '';
    }

    let items = await Promise.all(runErrors.map(({ title, error }) => {
      return this.#presentListItem(this.#shortenPaths(title), error ? [error] : []);
    }));

    return presentBlock('Errors:', items);
  }

  async #presentTestFile({ file, results, listedTests }) {
    let items = await Promise.all(listedTests.flatMap(listedTest => this.#presentListedTest(listedTest)));
    return presentBlock(`Test: ${this.#shortenPaths(file)} (${presentTestCounts({ results, listedTests })})`, items);
  }

  #presentListedTest({ name, results }) {
    if (results.length === 0) {
      return [this.#presentListItem(`${name}: not found or did not run`)];
    }

    return results.map(result => this.#presentTestResult(result));
  }

  #presentTestResult(result) {
    let { node, errors } = result;

    if (TestNodeResult.isFailed(result)) {
      return this.#presentListItem(`${node.fullName}: failed as expected`, errors);
    } else if (TestNodeResult.isSkipped(result)) {
      return this.#presentListItem(`${node.fullName}: skipped`);
    } else {
      return this.#presentListItem(`${node.fullName}: still passes`);
    }
  }

  async #presentListItem(title, errors=[]) {
    let errorTexts = await Promise.all(errors.map(error => presentError(error, this.#context)));
    let details = errorTexts.map(text => `\n${indentText(text, 4)}\n`).join('');

    return details ? `- ${title}\n${details}\n` : `- ${title}\n`;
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

function presentBlock(heading, items) {
  return `${heading}\n${items.join('')}`.trimEnd();
}

function presentTestCounts({ results, listedTests }) {
  if (results.length === 0) {
    return "no tests ran";
  }

  let failedListedCount = listedTests.filter(({ hasFailed }) => hasFailed).length;
  let failedCount = results.filter(TestNodeResult.isFailed).length;

  return `${failedListedCount} of ${listedTests.length} listed tests failed, ${failedCount} of ${results.length} in total`;
}

function presentCounts(mutationCaseResults) {
  let verifiedCount = mutationCaseResults.filter(({ success }) => success).length;
  return `Total: ${mutationCaseResults.length}, Not verified: ${mutationCaseResults.length - verifiedCount}`;
}
