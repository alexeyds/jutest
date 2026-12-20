import path from "path";
import { jutest } from "jutest";
import { loadTestFile } from "#runtime/load-test-file";
import { RunManifest } from "#runtime/run-manifest/index";
import { runTest } from "#runtime/run-test";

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
      tests.push(...collectTests(await loadTestFile(file, jutest.declarationCollector)));
    }

    for (let test of tests) {
      let result = await runTest(test);
      console.log(`${test.scope.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}

function collectTests(node) {
  return node.isTest() ? [node] : node.children.flatMap(collectTests);
}
