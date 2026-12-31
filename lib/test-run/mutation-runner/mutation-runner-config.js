import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";

export class MutationRunnerConfig {
  constructor({
    locations=[],
    includeFilePatterns=['*.txt'],
    excludePaths=['node_modules'],
    verbose=false,
    runCommand='jutest run-mutations',
    testRunnerConfig={},
  }={}) {
    this.locations = locations;
    this.includeFilePatterns = includeFilePatterns;
    this.excludePaths = excludePaths;
    this.verbose = verbose;
    this.runCommand = runCommand;
    this.testRunnerConfig = new TestRunnerConfig({ ...testRunnerConfig, verbose });
  }

  get rootDir() {
    return this.testRunnerConfig.rootDir;
  }

  get reporterContext() {
    let { verbose, runCommand } = this;
    let { output, rootDir } = this.testRunnerConfig;

    return { output, rootDir, runCommand, verbose };
  }
}
