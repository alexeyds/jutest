import inspector from "node:inspector";

let CHECK_INTERVAL = 50;

export class WorkerWatchdog {
  #heartbeat;
  #runProgress;
  #defaultTimeout;
  #gracePeriod;
  #loadingTimeout;
  #lastBeatCount = 0;
  #unresponsiveFor = 0;
  #timer = null;

  constructor({ heartbeat, runProgress, defaultTimeout=Infinity, gracePeriod=1000, loadingTimeout=30_000 }) {
    this.#heartbeat = heartbeat;
    this.#runProgress = runProgress;
    this.#defaultTimeout = defaultTimeout;
    this.#gracePeriod = gracePeriod;
    this.#loadingTimeout = loadingTimeout;
  }

  start({ onHang }) {
    this.#timer = setInterval(() => {
      this.#checkHeartbeat();

      if (this.#unresponsiveFor > this.#timeout + this.#gracePeriod) {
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
    return isLoading ? this.#loadingTimeout : currentNode?.tags.timeout ?? this.#defaultTimeout;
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
