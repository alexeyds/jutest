import path from "path";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { OrderTypes } from "#test-run/test-runner/order-types";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

let MAX_RANDOM_SEED = 100_000;
let DEFAULT_TEST_TIMEOUT = 5000;
let DEFAULT_FILE_LOAD_TIMEOUT = 30_000;

export class TestRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locations=[],
    includeFilePatterns=['*.{test,spec}.*'],
    excludePaths=['node_modules'],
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
    this.includeFilePatterns = includeFilePatterns;
    this.excludePaths = excludePaths;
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

  buildRunManifest(files) {
    let { includeTags, excludeTags, seed } = this;

    return {
      testFiles: this.#orderFiles(files.map(({ file }) => file)),
      testLines: buildTestLines(files),
      includeTags,
      excludeTags,
      seed,
    };
  }

  #orderFiles(files) {
    let { rootDir, seed } = this;
    return seed === null ? files : shuffleBySeed(files, { seed, getKey: file => path.relative(rootDir, file) });
  }
}

function buildTestLines(files) {
  let filesWithLines = files.filter(({ lines }) => lines.length > 0);
  return Object.fromEntries(filesWithLines.map(({ file, lines }) => [file, lines]));
}

function randomSeed() {
  return Math.trunc(Math.random() * MAX_RANDOM_SEED);
}
