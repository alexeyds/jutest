export class MutationRunResult {
  baselineRunResult = null;
  errors = [];
  files = [];

  get success() {
    return !this.#hasErrors && !this.#isBaselineFailed;
  }

  get #hasErrors() {
    let cases = this.files.flatMap(file => file.cases);

    return [this, ...this.files, ...cases].some(({ errors }) => errors.length > 0);
  }

  get #isBaselineFailed() {
    return this.baselineRunResult?.success === false;
  }
}
