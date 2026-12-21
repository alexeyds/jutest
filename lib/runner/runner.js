import path from "path";
import { Runtime, RuntimeEvents } from "#runtime/index";
import { TestNode } from "#runtime/test-tree/index";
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

    let runtime = new Runtime();
    runtime.onEvent(logRuntimeEvent);

    await runtime.run(runManifest);
  }
}

function logRuntimeEvent({ type, payload }) {
  if (type === RuntimeEvents.Types.error) {
    logError(payload);
  } else if (type === RuntimeEvents.Types.nodeEnd && TestNode.isTest(payload.nodeResult.node)) {
    logTestResult(payload.nodeResult);
  }
}

function logError({ title, error }) {
  console.log(title);

  if (error) {
    logSerializedError(error);
  }
}

function logTestResult({ node, status, errors }) {
  console.log(`${node.fullName}: ${status}`);
  errors.forEach(logSerializedError);
}

function logSerializedError({ header, stack }) {
  console.log(stack ? `${header}\n${stack}` : header);
}
