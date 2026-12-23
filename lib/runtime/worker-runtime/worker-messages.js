let Types = {
  runtimeEvent: 'runtimeEvent',
  finished: 'finished',
};

export let WorkerMessages = {
  Types,

  runtimeEvent(event) {
    return { type: Types.runtimeEvent, event };
  },

  finished() {
    return { type: Types.finished };
  },
};
