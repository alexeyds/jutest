export class MutationRunResult {
  baselineRunResult = null;
  errors = [];
  files = [];

  get success() {
    let cases = this.files.flatMap(file => file.cases);

    return [this, ...this.files, ...cases].every(({ errors }) => errors.length === 0);
  }
}
