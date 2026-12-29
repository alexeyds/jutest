import { parentPort, workerData } from "node:worker_threads";
import { Runtime } from "#test-run/runtime/runtime";
import { Heartbeat } from "./heartbeat.js";
import { WorkerMessages } from "./worker-messages.js";

export async function runInWorker() {
  let outputFlushers = [process.stdout, process.stderr].map(createFlusher);
  let { runtimeConfig, runManifest, heartbeatBuffer } = workerData;
  let runtime = new Runtime(runtimeConfig);

  runtime.onEvent(event => parentPort.postMessage(WorkerMessages.runtimeEvent(event)));

  let heartbeat = new Heartbeat(heartbeatBuffer);
  heartbeat.beat();
  heartbeat.start();

  await runtime.run(runManifest);
  await Promise.all(outputFlushers.map(flush => flush()));

  parentPort.postMessage(WorkerMessages.finished());
}

function createFlusher(stream) {
  let originalWrite = stream.write.bind(stream);
  return () => new Promise(resolve => originalWrite('', resolve));
}
