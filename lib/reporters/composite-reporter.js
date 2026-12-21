import { inspect } from "node:util";

export class CompositeReporter {
  #activeReporters;
  #onReporterError;
  #queue = Promise.resolve();

  constructor(context, { reporters, onReporterError=details => writeReporterError(context.output, details) }) {
    this.#activeReporters = reporters.map(definition => buildReporter(context, definition));
    this.#onReporterError = onReporterError;
  }

  onRunStart(runManifest) {
    return this.#enqueueHook('onRunStart', runManifest);
  }

  onTestPlanUpdate(testTree) {
    return this.#enqueueHook('onTestPlanUpdate', testTree);
  }

  onTestNodeStart(node, testTree) {
    return this.#enqueueHook('onTestNodeStart', node, testTree);
  }

  onTestNodeEnd(nodeResult, testTree) {
    return this.#enqueueHook('onTestNodeEnd', nodeResult, testTree);
  }

  onError(runtimeError) {
    return this.#enqueueHook('onError', runtimeError);
  }

  onRunEnd(runResult) {
    return this.#enqueueHook('onRunEnd', runResult);
  }

  #enqueueHook(hookName, ...args) {
    this.#queue = this.#queue.then(() => this.#callReporters(hookName, args));
    return this.#queue;
  }

  async #callReporters(hookName, args) {
    for (let reporter of this.#activeReporters) {
      try {
        await reporter[hookName]?.(...args);
      } catch (error) {
        this.#disableReporter(reporter);
        this.#onReporterError({ reporter, hookName, error });
      }
    }
  }

  #disableReporter(reporter) {
    this.#activeReporters = this.#activeReporters.filter(r => r !== reporter);
  }
}

function buildReporter(context, definition) {
  let [ReporterClass, options={}] = [definition].flat();
  return new ReporterClass(context, options);
}

function writeReporterError(output, { reporter, hookName, error }) {
  output.write(`\n${reporter.constructor.name} failed in ${hookName} and was disabled: ${inspect(error)}\n\n`);
}
