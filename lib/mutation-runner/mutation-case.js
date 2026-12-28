export class MutationCase {
  constructor({ file, title, sourceOverrides, testLocations }) {
    this.file = file;
    this.title = title;
    this.sourceOverrides = sourceOverrides;
    this.testLocations = testLocations;
  }
}
