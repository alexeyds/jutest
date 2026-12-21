import path from "path";
import { parseFrameLocation } from "#utils/parse-frame-location";

export function parseVisibleFrames(stack) {
  return stack
    .split('\n')
    .map(frame => ({ text: frame.trim(), location: parseFrameLocation(frame) }))
    .filter(({ location }) => !location?.file.startsWith('node:'));
}

export function findSourceFrame(frames, { rootDir }) {
  let fileFrames = frames.filter(({ location }) => location && path.isAbsolute(location.file));
  return fileFrames.find(({ location }) => isProjectFile(location.file, rootDir)) ?? fileFrames[0] ?? null;
}

function isProjectFile(file, rootDir) {
  let [topDirectory, ...nestedPath] = path.relative(rootDir, file).split(path.sep);
  return topDirectory !== '..' && ![topDirectory, ...nestedPath].includes('node_modules');
}
