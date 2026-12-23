import { CompositeReporter } from "#reporters/composite-reporter";
import { RuntimeEvents } from "#runtime/index";
import { RunManifest } from "#runner/run-manifest/index";
import { RunnerConfig } from "#runner/runner-config";
import { runTests } from "#test-run/index";

export class Runner {
  #config;

  static async init(config) {
    return new Runner(config);
  }

  constructor(config) {
    this.#config = new RunnerConfig(config);
  }

  async run() {
    let { runManifestConfig, runtimeConfig, reporterContext, reporters } = this.#config;

    let reporter = new CompositeReporter(reporterContext, { reporters });
    let runManifest = await RunManifest.init(runManifestConfig);

    reporter.onRunStart(runManifest);

    let runResult = await runTests(runManifest, {
      runtimeConfig,
      onEvent: (event, testTree) => reportRuntimeEvent(reporter, event, testTree),
    });

    await reporter.onRunEnd(runResult);

    return runResult;
  }
}

function reportRuntimeEvent(reporter, { type, payload }, testTree) {
  switch (type) {
    case RuntimeEvents.Types.testTreeReady:
      reporter.onTestPlanUpdate(testTree);
      break;
    case RuntimeEvents.Types.nodeStart:
      reporter.onTestNodeStart(payload.node, testTree);
      break;
    case RuntimeEvents.Types.nodeEnd:
      reporter.onTestNodeEnd(payload.nodeResult, testTree);
      break;
    case RuntimeEvents.Types.error:
      reporter.onError(payload);
      break;
  }
}
