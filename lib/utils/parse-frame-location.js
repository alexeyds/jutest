import { fileURLToPath } from "url";

let NAMED_FRAME_PATTERN = /^\s*at (?:(?! \().)+ \((?!eval at )(?<path>.+):(?<line>\d+):(?<column>\d+)\)$/;
let ANONYMOUS_FRAME_PATTERN = /^\s*at (?:async )?(?<path>.+):(?<line>\d+):(?<column>\d+)$/;

export function parseFrameLocation(frame) {
  let match = frame.match(NAMED_FRAME_PATTERN) ?? frame.match(ANONYMOUS_FRAME_PATTERN);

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
