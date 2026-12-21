import { TestNodeResult } from "#runtime/test-node-result";
import { presentError } from "#reporters/presenters/error";
import { indentText, prefixText } from "#reporters/presenters/text-layout";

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

    let sections = [];

    for (let [index, failedTest] of failedTests.entries()) {
      sections.push(await this.#presentFailedTest(failedTest, index + 1));
    }

    this.#context.output.write(`\nFailures:\n\n${sections.join('')}`);
  }

  async #presentFailedTest({ node, errors }, testNumber) {
    let errorTexts = await Promise.all(errors.map(error => presentError(error, this.#context)));
    let numberedErrors = errors.length > 1
      ? errorTexts.map((text, index) => prefixText(`${testNumber}.${index + 1}) `, text))
      : errorTexts;
    let section = prefixText(`${testNumber}) `, `${node.fullName}\n\n${numberedErrors.join('\n\n')}`);

    return `\n${indentText(section, 2)}\n`;
  }
}
