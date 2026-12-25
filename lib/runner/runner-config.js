import path from "path";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";

export class RunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locationsToRun=[],
    includeTestFilePatterns=['*.{test,spec}.*'],
    excludeTestPaths=['node_modules'],
    includeTags={},
    excludeTags={},
    testTimeout=5000,
    fileLoadTimeout=30_000,
    runCommand='jutest',
    output=Output.stderr(),
    reporters=progressReporterPreset,
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.locationsToRun = locationsToRun;
    this.includeTestFilePatterns = includeTestFilePatterns;
    this.excludeTestPaths = excludeTestPaths;
    this.includeTags = includeTags;
    this.excludeTags = excludeTags;
    this.testTimeout = testTimeout;
    this.fileLoadTimeout = fileLoadTimeout;
    this.runCommand = runCommand;
    this.output = output;
    this.reporters = reporters;
  }

  get runManifestConfig() {
    let { rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths, includeTags, excludeTags } = this;
    return { rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths, includeTags, excludeTags };
  }

  get runtimeConfig() {
    let { testTimeout, fileLoadTimeout } = this;
    return { testTimeout, fileLoadTimeout };
  }

  get reporterContext() {
    let { output, rootDir, runCommand } = this;
    return { output, rootDir, runCommand };
  }
}
