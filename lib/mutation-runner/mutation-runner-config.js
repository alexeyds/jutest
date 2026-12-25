import path from "path";
import { Output } from "#reporters/output";

export class MutationRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    casesText='',
    testTimeout=5000,
    fileLoadTimeout=30_000,
    output=Output.stderr(),
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.casesText = casesText;
    this.testTimeout = testTimeout;
    this.fileLoadTimeout = fileLoadTimeout;
    this.output = output;
  }

  get runtimeConfig() {
    let { testTimeout, fileLoadTimeout } = this;
    return { testTimeout, fileLoadTimeout };
  }

  get reporterContext() {
    let { output, rootDir } = this;
    return { output, rootDir };
  }
}
