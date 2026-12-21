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

export function presentFrame({ text }, { rootDir }) {
  return text.replace('file://', '').replace(path.join(rootDir, path.sep), `.${path.sep}`);
}

function isProjectFile(file, rootDir) {
  let [topDirectory, ...nestedPath] = path.relative(rootDir, file).split(path.sep);
  return topDirectory !== '..' && ![topDirectory, ...nestedPath].includes('node_modules');
}
