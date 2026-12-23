import inspector from "node:inspector";

let CHECK_INTERVAL = 50;
let GRACE_PERIOD = 1000;

export class WorkerWatchdog {
  #heartbeat;
  #runProgress;
  #testTimeout;
  #fileLoadTimeout;
  #lastBeatCount = 0;
  #unresponsiveFor = 0;
  #timer = null;

  constructor({ heartbeat, runProgress, testTimeout=Infinity, fileLoadTimeout=Infinity }) {
    this.#heartbeat = heartbeat;
    this.#runProgress = runProgress;
    this.#testTimeout = testTimeout;
    this.#fileLoadTimeout = fileLoadTimeout;
  }

  start({ onHang }) {
    this.#timer = setInterval(() => {
      this.#checkHeartbeat();

      if (this.#unresponsiveFor > this.#timeout + GRACE_PERIOD) {
        this.stop();
        onHang({ timeout: this.#timeout });
      }
    }, CHECK_INTERVAL);
  }

  stop() {
    clearInterval(this.#timer);
  }

  registerActivity() {
    this.#unresponsiveFor = 0;
  }

  get #timeout() {
    let { isLoading, currentNode } = this.#runProgress;
    return isLoading ? this.#fileLoadTimeout : currentNode?.tags.timeout ?? this.#testTimeout;
  }

  #checkHeartbeat() {
    let { count } = this.#heartbeat;
    let hasStarted = count > 0;
    let isResponsive = count !== this.#lastBeatCount;

    this.#lastBeatCount = count;

    if (!hasStarted || isResponsive || isDebuggerActive()) {
      this.#unresponsiveFor = 0;
    } else {
      this.#unresponsiveFor += CHECK_INTERVAL;
    }
  }
}

function isDebuggerActive() {
  return inspector.url() !== undefined;
}
