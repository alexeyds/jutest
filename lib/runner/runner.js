import path from "path";
import { Runtime } from "#runtime/index";
import { RunManifest } from "#runner/run-manifest/index";

export class Runner {
  static async init(config) {
    return new Runner(config);
  }

  constructor({ rootDir=process.cwd(), locationsToRun, includeTestFilePatterns, excludeTestPaths }) {
    this.rootDir = path.resolve(rootDir);
    this.locationsToRun = locationsToRun;
    this.includeTestFilePatterns = includeTestFilePatterns;
    this.excludeTestPaths = excludeTestPaths;
  }

  async run() {
    let runManifest = await RunManifest.init({
      rootDir: this.rootDir,
      locationsToRun: this.locationsToRun,
      includeTestFilePatterns: this.includeTestFilePatterns,
      excludeTestPaths: this.excludeTestPaths,
    });

    await new Runtime().run(runManifest);
  }
}
