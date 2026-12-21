import path from "path";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";

export class RunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locationsToRun=[],
    includeTestFilePatterns=['*.{test,spec}.*'],
    excludeTestPaths=['node_modules'],
    defaultTimeout=5000,
    runCommand='jutest',
    output=Output.stderr(),
    reporters=progressReporterPreset,
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.locationsToRun = locationsToRun;
    this.includeTestFilePatterns = includeTestFilePatterns;
    this.excludeTestPaths = excludeTestPaths;
    this.defaultTimeout = defaultTimeout;
    this.runCommand = runCommand;
    this.output = output;
    this.reporters = reporters;
  }

  get runManifestConfig() {
    let { rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths } = this;
    return { rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths };
  }

  get runtimeConfig() {
    let { defaultTimeout } = this;
    return { defaultTimeout };
  }

  get reporterContext() {
    let { output, rootDir, runCommand } = this;
    return { output, rootDir, runCommand };
  }
}
