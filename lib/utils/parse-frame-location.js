import { fileURLToPath } from "url";

let FRAME_LOCATION_PATTERN = /(?:\(|at (?:async )?)(?<path>[^()]+?):(?<line>\d+):(?<column>\d+)\)?$/;

export function parseFrameLocation(frame) {
  let match = frame.match(FRAME_LOCATION_PATTERN);

  if (!match) {
    return null;
  }

  let { path, line, column } = match.groups;

  return {
    file: path.startsWith('file://') ? fileURLToPath(path) : path,
    line: Number(line),
    column: Number(column),
  };
}
