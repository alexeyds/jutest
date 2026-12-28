import path from "path";
import { readdir, stat } from "fs/promises";
import { parseLocation } from "./parse-location.js";
import { PathFilter } from "./path-filter.js";

export async function discoverFilesToRun(locations, { rootDir, includePatterns, excludePaths }) {
  let pathFilter = new PathFilter({ rootDir, includePatterns, excludePaths });
  let linesByFile = new Map();

  for (let location of locations) {
    let { path: locationPath, lines } = parseLocation(location);

    for (let file of await findFilesInLocation({ path: path.resolve(rootDir, locationPath), lines }, pathFilter)) {
      linesByFile.set(file, combineLines(linesByFile.get(file), lines));
    }
  }

  return [...linesByFile.keys()].sort().map(file => ({ file, lines: linesByFile.get(file) }));
}

function combineLines(knownLines, lines) {
  let isWholeFileIncluded = knownLines?.length === 0 || lines.length === 0;
  return isWholeFileIncluded ? [] : [...(knownLines ?? []), ...lines];
}

async function findFilesInLocation({ path: locationPath, lines }, pathFilter) {
  let locationStats = await stat(locationPath);

  if (locationStats.isFile()) {
    return [locationPath];
  }

  if (lines.length > 0) {
    throw new Error(`Line numbers can only be used with files, but ${locationPath} is a directory`);
  }

  return findFilesInDirectory(locationPath, pathFilter);
}

async function findFilesInDirectory(directoryPath, pathFilter) {
  let files = [];

  for (let entry of await readdir(directoryPath, { withFileTypes: true })) {
    let entryPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory() && pathFilter.isSearchableDirectory(entryPath)) {
      files.push(...await findFilesInDirectory(entryPath, pathFilter));
    } else if (entry.isFile() && pathFilter.isIncludedFile(entryPath)) {
      files.push(entryPath);
    }
  }

  return files;
}
