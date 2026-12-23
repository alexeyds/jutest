import { WorkerRuntime } from "#runtime/index";
import { RunResultBuilder } from "./run-result-builder.js";

export async function runTests(runManifest, { runtimeConfig, onEvent=() => {} }={}) {
  let runResultBuilder = new RunResultBuilder();
  let runtime = new WorkerRuntime(runtimeConfig);

  runtime.onEvent(event => {
    runResultBuilder.processRuntimeEvent(event);
    onEvent(event, runResultBuilder.testTree);
  });

  let startedAt = performance.now();
  await runtime.run(runManifest);

  return runResultBuilder.finish({ duration: performance.now() - startedAt });
}
