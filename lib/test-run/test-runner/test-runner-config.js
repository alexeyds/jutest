import path from "path";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { DEFAULT_FILE_LOAD_TIMEOUT, DEFAULT_TEST_TIMEOUT } from "#test-run/test-runner/default-timeouts";
import { OrderTypes } from "#test-run/test-runner/order-types";

let MAX_RANDOM_SEED = 100_000;

export class TestRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locations=[],
    includeTestFilePatterns=['*.{test,spec}.*'],
    excludeTestPaths=['node_modules'],
    includeTags={},
    excludeTags={},
    order=OrderTypes.random,
    seed=randomSeed(),
    setupFile=null,
    testTimeout=DEFAULT_TEST_TIMEOUT,
    fileLoadTimeout=DEFAULT_FILE_LOAD_TIMEOUT,
    runCommand='jutest',
    output=Output.stderr(),
    reporters=progressReporterPreset,
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.locations = locations;
    this.includeTestFilePatterns = includeTestFilePatterns;
    this.excludeTestPaths = excludeTestPaths;
    this.includeTags = includeTags;
    this.excludeTags = excludeTags;
    this.order = order;
    this.seed = order === OrderTypes.random ? seed : null;
    this.setupFile = setupFile === null ? null : path.resolve(this.rootDir, setupFile);
    this.testTimeout = testTimeout;
    this.fileLoadTimeout = fileLoadTimeout;
    this.runCommand = runCommand;
    this.output = output;
    this.reporters = reporters;
  }

  get runtimeConfig() {
    let { setupFile, testTimeout, fileLoadTimeout } = this;
    return { setupFile, testTimeout, fileLoadTimeout };
  }

  get reporterContext() {
    let { output, rootDir, runCommand } = this;
    return { output, rootDir, runCommand };
  }
}

function randomSeed() {
  return Math.trunc(Math.random() * MAX_RANDOM_SEED);
}
