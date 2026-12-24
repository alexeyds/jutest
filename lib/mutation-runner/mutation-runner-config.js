import path from "path";

export class MutationRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    casesText='',
    testTimeout=5000,
    fileLoadTimeout=30_000,
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.casesText = casesText;
    this.testTimeout = testTimeout;
    this.fileLoadTimeout = fileLoadTimeout;
  }

  get runtimeConfig() {
    let { testTimeout, fileLoadTimeout } = this;
    return { testTimeout, fileLoadTimeout };
  }
}
