export let originalTimers = {
  setTimeout,
  clearTimeout,
  now: performance.now.bind(performance),
};
