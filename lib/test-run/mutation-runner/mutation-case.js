export class MutationCase {
  constructor({ file, title, sourceOverrides, testFiles }) {
    this.file = file;
    this.title = title;
    this.sourceOverrides = sourceOverrides;
    this.testFiles = testFiles;
  }
}
