import { WorkerRuntime } from "#runtime/index";
import { RunResultBuilder } from "./run-result-builder.js";

export async function runTests(runManifest, { runtimeConfig, sourceOverrides, onEvent=() => {} }={}) {
  let runResultBuilder = new RunResultBuilder();
  let runtime = new WorkerRuntime(runtimeConfig);

  runtime.onEvent(event => {
    runResultBuilder.processRuntimeEvent(event);
    onEvent(event, runResultBuilder.testTree);
  });

  let startedAt = performance.now();
  let { loadedSourceOverrides } = await runtime.run(runManifest, { sourceOverrides });

  return runResultBuilder.finish({ duration: performance.now() - startedAt, loadedSourceOverrides });
}
