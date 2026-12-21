export function presentDuration(milliseconds) {
  let seconds = milliseconds / 1000;
  return `${seconds.toFixed(2)}s`;
}
