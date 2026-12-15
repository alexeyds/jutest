export class PairsInProgress {
  #expectedByActual = new Map();

  has(actual, expected) {
    return this.#expectedByActual.get(actual)?.has(expected) ?? false;
  }

  add(actual, expected) {
    if (!this.#expectedByActual.has(actual)) {
      this.#expectedByActual.set(actual, new Set());
    }

    this.#expectedByActual.get(actual).add(expected);
  }

  delete(actual, expected) {
    this.#expectedByActual.get(actual).delete(expected);
  }
}
