import { Runtime, RuntimeEvents } from "#runtime/index";
import { TestNode } from "#runtime/test-tree/index";
import { RunManifest } from "#runner/run-manifest/index";
import { RunnerConfig } from "#runner/runner-config";

export class Runner {
  #config;

  static async init(config) {
    return new Runner(config);
  }

  constructor(config) {
    this.#config = new RunnerConfig(config);
  }

  async run() {
    let runManifest = await RunManifest.init(this.#config.runManifestConfig);

    let runtime = new Runtime(this.#config.runtimeConfig);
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
