import path from "path";
import { readdir, stat } from "fs/promises";
import { Result } from "#utils/result";
import { parseLocation } from "./parse-location.js";
import { PathFilter } from "./path-filter.js";

export async function discoverFilesToRun(locations, { rootDir, includePatterns, excludePaths }) {
  let pathFilter = new PathFilter({ rootDir, includePatterns, excludePaths });
  let results = await Promise.all(locations.map(location => findFilesInLocation(location, { rootDir, pathFilter })));

  return Result.run(unwrap => combineFiles(unwrap(Result.all(results)).flat()));
}

function combineFiles(foundFiles) {
  let linesByFile = new Map();

  for (let { file, lines } of foundFiles) {
    linesByFile.set(file, combineLines(linesByFile.get(file), lines));
  }

  return [...linesByFile.keys()].sort().map(file => ({ file, lines: linesByFile.get(file) }));
}

function combineLines(knownLines, lines) {
  let isWholeFileIncluded = knownLines?.length === 0 || lines.length === 0;
  return isWholeFileIncluded ? [] : [...(knownLines ?? []), ...lines];
}

function findFilesInLocation(location, { rootDir, pathFilter }) {
  return Result.run(async unwrap => {
    let { path: relativePath, lines } = parseLocation(location);
    let locationPath = path.resolve(rootDir, relativePath);
    let locationStats = unwrap(await readPath(locationPath, () => stat(locationPath)));

    if (locationStats.isFile()) {
      return [{ file: locationPath, lines }];
    }

    if (lines.length > 0) {
      unwrap(Result.failure([`Line numbers can only be used with files, but ${locationPath} is a directory`]));
    }

    let files = unwrap(await findFilesInDirectory(locationPath, pathFilter));
    return files.map(file => ({ file, lines: [] }));
  });
}

function findFilesInDirectory(directoryPath, pathFilter) {
  return Result.run(async unwrap => {
    let entries = unwrap(await readPath(directoryPath, () => readdir(directoryPath, { withFileTypes: true })));
    let files = [];

    for (let entry of entries) {
      let entryPath = path.join(directoryPath, entry.name);

      if (entry.isDirectory() && pathFilter.isSearchableDirectory(entryPath)) {
        files.push(...unwrap(await findFilesInDirectory(entryPath, pathFilter)));
      } else if (entry.isFile() && pathFilter.isIncludedFile(entryPath)) {
        files.push(entryPath);
      }
    }

    return files;
  });
}

async function readPath(fileOrDirectory, read) {
  try {
    return Result.success(await read());
  } catch(error) {
    return Result.failure([`Can't read ${fileOrDirectory} (${error.code})`]);
  }
}
