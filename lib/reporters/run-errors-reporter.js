import { presentError } from "#reporters/presenters/error";
import { presentNumberedList } from "#reporters/presenters/numbered-list";
import { shortenPaths } from "#reporters/presenters/shorten-paths";

export class RunErrorsReporter {
  #context;

  constructor(context) {
    this.#context = context;
  }

  async onRunEnd({ errors }) {
    if (errors.length === 0) {
      return;
    }

    let items = await Promise.all(errors.map(async ({ title, error }) => ({
      title: shortenPaths(title, this.#context),
      details: error && await presentError(error, this.#context),
    })));

    this.#context.output.write(presentNumberedList('Errors', items));
  }
}
