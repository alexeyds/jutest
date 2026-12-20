import { createMixin } from "./create-mixin.js";

export class EventFeed {
  #listeners = new Set();

  onEvent(listener) {
    this.#listeners.add(listener);
  }

  offEvent(listener) {
    this.#listeners.delete(listener);
  }

  emit(event) {
    this.#listeners.forEach(listener => listener(event));
  }

  clear() {
    this.#listeners.clear();
  }
}

export let EventFeedMixin = createMixin(EventFeed, { expose: ['onEvent', 'offEvent'] });
