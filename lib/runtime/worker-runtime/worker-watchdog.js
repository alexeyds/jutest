import inspector from "node:inspector";

let CHECK_INTERVAL = 50;

export class WorkerWatchdog {
  #heartbeat;
  #runProgress;
  #defaultTimeout;
  #gracePeriod;
  #loadingLimit;
  #lastBeatCount = 0;
  #unresponsiveFor = 0;
  #timer = null;

  constructor({ heartbeat, runProgress, defaultTimeout=Infinity, gracePeriod=1000, loadingLimit=30_000 }) {
    this.#heartbeat = heartbeat;
    this.#runProgress = runProgress;
    this.#defaultTimeout = defaultTimeout;
    this.#gracePeriod = gracePeriod;
    this.#loadingLimit = loadingLimit;
  }

  start({ onHang }) {
    this.#timer = setInterval(() => {
      this.#checkHeartbeat();

      if (this.#unresponsiveFor > this.#unresponsiveLimit) {
        this.stop();
        onHang();
      }
    }, CHECK_INTERVAL);
  }

  stop() {
    clearInterval(this.#timer);
  }

  registerActivity() {
    this.#unresponsiveFor = 0;
  }

  get #unresponsiveLimit() {
    let { isLoading, currentNode } = this.#runProgress;

    if (isLoading) {
      return this.#loadingLimit;
    }

    let timeout = currentNode?.tags.timeout ?? this.#defaultTimeout;
    return timeout + this.#gracePeriod;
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
