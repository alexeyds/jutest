import { CompositeReporter } from "#reporters/composite-reporter";
import { RuntimeEvents } from "#test-run/data/runtime-events";
import { FileDiscovery } from "#test-run/file-discovery/index";
import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";
import { runTests } from "#test-run/runtime/index";
import { RunResultBuilder } from "#test-run/data/run-result-builder";

export class TestRunner {
  #config;

  static async init(config) {
    return new TestRunner(config);
  }

  constructor(config) {
    this.#config = new TestRunnerConfig(config);
  }

  async run() {
    let { runtimeConfig, reporterContext, reporters } = this.#config;

    let reporter = new CompositeReporter(reporterContext, { reporters });
    let { success, errors, value: files } = await FileDiscovery.run(this.#config);

    if (!success) {
      return reportInvalidRun(reporter, errors);
    }

    let runManifest = this.#config.buildRunManifest(files);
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
