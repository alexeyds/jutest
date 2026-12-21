import { readFile } from "fs/promises";

export async function readSourceLine({ file, line }) {
  let source;

  try {
    source = await readFile(file, 'utf8');
  } catch {
    return `(Unable to read file ${file})`;
  }

  let sourceLine = source.split('\n')[line - 1];
  return sourceLine === undefined ? `(Unable to read line ${file}:${line})` : sourceLine.trim();
}
