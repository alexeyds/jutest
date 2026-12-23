import { parentPort, workerData } from "node:worker_threads";
import { Runtime } from "#runtime/runtime";
import { WorkerMessages } from "./worker-messages.js";

let outputFlushers = [process.stdout, process.stderr].map(createFlusher);
let { runtimeConfig, runManifest } = workerData;
let runtime = new Runtime(runtimeConfig);

runtime.onEvent(event => parentPort.postMessage(WorkerMessages.runtimeEvent(event)));

await runtime.run(runManifest);
await Promise.all(outputFlushers.map(flush => flush()));

parentPort.postMessage(WorkerMessages.finished());

function createFlusher(stream) {
  let originalWrite = stream.write.bind(stream);
  return () => new Promise(resolve => originalWrite('', resolve));
}
