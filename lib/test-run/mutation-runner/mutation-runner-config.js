import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";

export class MutationRunnerConfig {
  constructor({
    locations=[],
    includeFilePatterns=['*.txt'],
    excludePaths=['node_modules'],
    testRunnerConfig={},
  }={}) {
    this.locations = locations;
    this.includeFilePatterns = includeFilePatterns;
    this.excludePaths = excludePaths;
    this.testRunnerConfig = new TestRunnerConfig(testRunnerConfig);
  }

  get rootDir() {
    return this.testRunnerConfig.rootDir;
  }

  get reporterContext() {
    let { output, rootDir } = this.testRunnerConfig;
    return { output, rootDir };
  }
}
