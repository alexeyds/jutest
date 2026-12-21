import path from "path";

export function shortenPaths(text, { rootDir }) {
  return text.replace('file://', '').replace(path.join(rootDir, path.sep), `.${path.sep}`);
}
