import { CompositeReporter } from "#reporters/composite-reporter";
import { RuntimeEvents, WorkerRuntime } from "#runtime/index";
import { RunManifest } from "#runner/run-manifest/index";
import { RunResultBuilder } from "#runner/run-result-builder";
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
    let { runManifestConfig, runtimeConfig, reporterContext, reporters } = this.#config;

    let reporter = new CompositeReporter(reporterContext, { reporters });
    let runResultBuilder = new RunResultBuilder();
    let runManifest = await RunManifest.init(runManifestConfig);
    let runtime = new WorkerRuntime(runtimeConfig);

    runtime.onEvent(event => {
      runResultBuilder.processRuntimeEvent(event);
      reportRuntimeEvent(reporter, event, runResultBuilder.testTree);
    });

    let startedAt = performance.now();

    reporter.onRunStart(runManifest);
    await runtime.run(runManifest);

    let runResult = runResultBuilder.finish({ duration: performance.now() - startedAt });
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
