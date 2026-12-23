import { parentPort, workerData } from "node:worker_threads";
import { applySourceOverrides } from "./source-overrides.js";
import { WorkerMessages } from "./worker-messages.js";

let { sourceOverrides } = workerData.runManifest;

if (sourceOverrides) {
  applySourceOverrides(sourceOverrides, {
    onLoad: file => parentPort.postMessage(WorkerMessages.sourceOverrideLoaded(file)),
  });
}

let { runInWorker } = await import("./run-in-worker.js");
await runInWorker();
