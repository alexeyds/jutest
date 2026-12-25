import path from "path";
import { readdir, stat } from "fs/promises";
import { shuffleBySeed } from "#utils/shuffle-by-seed";
import { parseLocation } from "./parse-location.js";
import { TestPathFilter } from "./test-path-filter.js";

export let RunManifest = {
  async init({ rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths, includeTags={}, excludeTags={}, seed=null }) {
    let locations = locationsToRun.map(parseLocation).map(({ path: locationPath, lines }) => ({
      path: path.resolve(rootDir, locationPath),
      lines,
    }));
    let pathFilter = new TestPathFilter({ rootDir, includeTestFilePatterns, excludeTestPaths });
    let linesByFile = await discoverTestFiles(locations, pathFilter);

    return {
      testFiles: orderFiles([...linesByFile.keys()], { rootDir, seed }),
      testLines: Object.fromEntries([...linesByFile].filter(([, lines]) => lines.length > 0)),
      includeTags,
      excludeTags,
      seed,
    };
  },
};

function orderFiles(files, { rootDir, seed }) {
  let sortedFiles = files.sort();
  return seed === null ? sortedFiles : shuffleBySeed(sortedFiles, { seed, getKey: file => path.relative(rootDir, file) });
}

async function discoverTestFiles(locations, pathFilter) {
  let linesByFile = new Map();

  for (let location of locations) {
    for (let file of await findFilesInLocation(location, pathFilter)) {
      linesByFile.set(file, combineLines(linesByFile.get(file), location.lines));
    }
  }

  return linesByFile;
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
    } else if (entry.isFile() && pathFilter.isTestFile(entryPath)) {
      files.push(entryPath);
    }
  }

  return files;
}
