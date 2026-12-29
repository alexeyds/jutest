let BEAT_INTERVAL = 20;

export class Heartbeat {
  #counter;

  constructor(buffer=new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)) {
    this.buffer = buffer;
    this.#counter = new Int32Array(buffer);
  }

  get count() {
    return Atomics.load(this.#counter, 0);
  }

  beat() {
    Atomics.add(this.#counter, 0, 1);
  }

  start() {
    setInterval(() => this.beat(), BEAT_INTERVAL).unref();
  }
}
