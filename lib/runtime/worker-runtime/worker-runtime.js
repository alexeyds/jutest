import { Worker } from "node:worker_threads";
import { RuntimeEvents } from "#runtime/runtime-events";
import { EventFeedMixin } from "#utils/event-feed";
import { Heartbeat } from "./heartbeat.js";
import { RunProgress } from "./run-progress.js";
import { WorkerMessages } from "./worker-messages.js";
import { WorkerWatchdog } from "./worker-watchdog.js";

let WORKER_ENTRY_URL = new URL("./worker-entry.js", import.meta.url);

export class WorkerRuntime {
  static { EventFeedMixin.mixInto(this) }

  #runtimeConfig;

  constructor(runtimeConfig={}) {
    this.#runtimeConfig = runtimeConfig;
  }

  async run(runManifest) {
    let heartbeat = new Heartbeat();
    let runProgress = new RunProgress();
    let { testTimeout, fileLoadTimeout } = this.#runtimeConfig;
    let watchdog = new WorkerWatchdog({ heartbeat, runProgress, testTimeout, fileLoadTimeout });
    let worker = new Worker(WORKER_ENTRY_URL, {
      workerData: { runtimeConfig: this.#runtimeConfig, runManifest, heartbeatBuffer: heartbeat.buffer },
    });

    let { interruption } = await waitForOutcome(worker, {
      watchdog,
      onEvent: event => {
        runProgress.processRuntimeEvent(event);
        this.#emit(event);
      },
    });

    watchdog.stop();
    await worker.terminate();

    if (interruption) {
      runProgress.buildInterruptionEvents(interruption).forEach(event => this.#emit(event));
    }
  }

  #emit(event) {
    EventFeedMixin.of(this).emit(event);
  }
}


function waitForOutcome(worker, { watchdog, onEvent }) {
  return new Promise(resolve => {
    watchdog.start({
      onHang: ({ timeout }) => resolve({ interruption: { reason: `Runtime timed out after ${timeout}ms` } }),
    });

    worker.on('message', message => {
      switch (message.type) {
        case WorkerMessages.Types.runtimeEvent:
          watchdog.registerActivity();
          onEvent(message.event);
          break;
        case WorkerMessages.Types.sourceOverrideLoaded:
          watchdog.registerActivity();
          onEvent(RuntimeEvents.sourceOverrideLoaded(message.file));
          break;
        case WorkerMessages.Types.finished:
          resolve({ interruption: null });
          break;
      }
    });

    worker.on('error', error => {
      resolve({ interruption: { reason: "Runtime crashed", cause: error } });
    });

    worker.on('exit', exitCode => {
      resolve({ interruption: { reason: `Runtime exited with code ${exitCode}` } });
    });
  });
}
