import { CompositeReporter } from "#reporters/composite-reporter";
import { RuntimeEvents } from "#runtime/index";
import { RunManifest } from "#runner/run-manifest";
import { RunnerConfig } from "#runner/runner-config";
import { runTests } from "#test-run/index";
import { RunResultBuilder } from "#test-run/run-result-builder";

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
    let { success, errors, value: runManifest } = await RunManifest.init(runManifestConfig);

    if (!success) {
      return reportInvalidRun(reporter, errors);
    }

    reporter.onRunStart(runManifest);

    let runResult = await runTests(runManifest, {
      runtimeConfig,
      onEvent: (event, testTree) => reportRuntimeEvent(reporter, event, testTree),
    });

    await reporter.onRunEnd(runResult);

    return runResult;
  }
}

async function reportInvalidRun(reporter, errors) {
  let runResultBuilder = new RunResultBuilder();

  reporter.onRunStart(RunManifest.empty());

  for (let event of errors.map(error => RuntimeEvents.error(error))) {
    runResultBuilder.processRuntimeEvent(event);
    reportRuntimeEvent(reporter, event, runResultBuilder.testTree);
  }

  let runResult = runResultBuilder.finish({ duration: 0 });
  await reporter.onRunEnd(runResult);

  return runResult;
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
