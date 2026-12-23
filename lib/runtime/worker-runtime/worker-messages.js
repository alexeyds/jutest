let Types = {
  runtimeEvent: 'runtimeEvent',
  sourceOverrideLoaded: 'sourceOverrideLoaded',
  finished: 'finished',
};

export let WorkerMessages = {
  Types,

  runtimeEvent(event) {
    return { type: Types.runtimeEvent, event };
  },

  sourceOverrideLoaded(file) {
    return { type: Types.sourceOverrideLoaded, file };
  },

  finished() {
    return { type: Types.finished };
  },
};
