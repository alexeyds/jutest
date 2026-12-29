let LOCATION_WITH_LINES_PATTERN = /^(?<path>.+?):(?<lines>\d+(?:,\d+)*)(?::(?<column>\d+))?$/;

export function parseLocation(location) {
  let match = location.match(LOCATION_WITH_LINES_PATTERN);

  if (!match) {
    return { path: location, lines: [] };
  }

  let { path, lines } = match.groups;
  return { path, lines: lines.split(',').map(Number) };
}
