import { Worker } from "node:worker_threads";
import { EventFeedMixin } from "#utils/event-feed";
import { RuntimeEvents } from "#runtime/runtime-events";
import { WorkerMessages } from "./worker-messages.js";

let WORKER_ENTRY_URL = new URL("./worker-entry.js", import.meta.url);

export class WorkerRuntime {
  #runtimeConfig;

  constructor(runtimeConfig) {
    this.#runtimeConfig = runtimeConfig;
  }

  async run(runManifest) {
    let worker = new Worker(WORKER_ENTRY_URL, {
      workerData: { runtimeConfig: this.#runtimeConfig, runManifest },
    });

    let { errorEvent } = await waitForOutcome(worker, { onEvent: event => this.#emit(event) });
    await worker.terminate();

    if (errorEvent) {
      this.#emit(errorEvent);
    }
  }

  #emit(event) {
    EventFeedMixin.of(this).emit(event);
  }
}

EventFeedMixin.mixInto(WorkerRuntime);

function waitForOutcome(worker, { onEvent }) {
  return new Promise(resolve => {
    worker.on('message', message => {
      switch (message.type) {
        case WorkerMessages.Types.runtimeEvent:
          onEvent(message.event);
          break;
        case WorkerMessages.Types.finished:
          resolve({ errorEvent: null });
          break;
      }
    });

    worker.on('error', error => {
      resolve({ errorEvent: RuntimeEvents.error("Runtime crashed", error) });
    });

    worker.on('exit', exitCode => {
      resolve({ errorEvent: RuntimeEvents.error(`Runtime exited with code ${exitCode} before finishing the run`) });
    });
  });
}
