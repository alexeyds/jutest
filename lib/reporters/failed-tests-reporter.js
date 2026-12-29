import { TestNodeResult } from "#test-run/data/test-node-result";
import { presentError } from "#reporters/presenters/error";
import { presentNumberedList } from "#reporters/presenters/numbered-list";
import { prefixText } from "#reporters/presenters/text-layout";

export class FailedTestsReporter {
  #context;

  constructor(context) {
    this.#context = context;
  }

  async onRunEnd({ testResults }) {
    let failedTests = Object.values(testResults).filter(TestNodeResult.isFailed);

    if (failedTests.length === 0) {
      return;
    }

    let items = await Promise.all(failedTests.map(async ({ node, errors }, index) => ({
      title: node.fullName,
      details: await this.#presentErrors(errors, index + 1),
    })));

    this.#context.output.write(presentNumberedList('Failures', items));
  }

  async #presentErrors(errors, testNumber) {
    let errorTexts = await Promise.all(errors.map(error => presentError(error, this.#context)));

    if (errorTexts.length > 1) {
      errorTexts = errorTexts.map((text, index) => prefixText(`${testNumber}.${index + 1}) `, text));
    }

    return errorTexts.join('\n\n');
  }
}
