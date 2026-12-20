import path from "path";
import { Runner } from "#runner/index";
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
    let runManifest = await RunManifest.init({
      rootDir: this.rootDir,
      locationsToRun: this.locationsToRun,
      includeTestFilePatterns: this.includeTestFilePatterns,
      excludeTestPaths: this.excludeTestPaths,
    });

    await new Runner().run(runManifest);
  }
}
