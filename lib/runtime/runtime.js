import path from "path";
import { pathToFileURL } from "url";
import { jutest } from "jutest";
import { TestSuite } from "#jutest/test-suite/index";
import { RunManifest } from "#runtime/run-manifest/index";

export class Runtime {
  static async init(config) {
    return new Runtime(config);
  }

  constructor({ rootDir=process.cwd(), locationsToRun, includeTestFilePatterns, excludeTestPaths }) {
    this.rootDir = path.resolve(rootDir);
    this.locationsToRun = locationsToRun;
    this.includeTestFilePatterns = includeTestFilePatterns;
    this.excludeTestPaths = excludeTestPaths;
  }

  async run() {
    let { testFiles } = await RunManifest.init({
      rootDir: this.rootDir,
      locationsToRun: this.locationsToRun,
      includeTestFilePatterns: this.includeTestFilePatterns,
      excludeTestPaths: this.excludeTestPaths,
    });

    let tests = [];

    for (let file of testFiles) {
      await import(pathToFileURL(file));
      tests.push(...await TestSuite.composeSpecs(jutest.specsRegistry.drain()));
    }

    for (let test of tests) {
      let result = await test.run();
      console.log(`${test.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}
