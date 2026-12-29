import path from "path";
import { Output } from "#reporters/output";
import { DEFAULT_FILE_LOAD_TIMEOUT, DEFAULT_TEST_TIMEOUT } from "#test-run/test-runner/default-timeouts";

export class MutationRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    casesText='',
    setupFile=null,
    testTimeout=DEFAULT_TEST_TIMEOUT,
    fileLoadTimeout=DEFAULT_FILE_LOAD_TIMEOUT,
    output=Output.stderr(),
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.casesText = casesText;
    this.setupFile = setupFile === null ? null : path.resolve(this.rootDir, setupFile);
    this.testTimeout = testTimeout;
    this.fileLoadTimeout = fileLoadTimeout;
    this.output = output;
  }

  get runtimeConfig() {
    let { setupFile, testTimeout, fileLoadTimeout } = this;
    return { setupFile, testTimeout, fileLoadTimeout };
  }

  get reporterContext() {
    let { output, rootDir } = this;
    return { output, rootDir };
  }
}
