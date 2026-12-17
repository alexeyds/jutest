import path from "path";
import { readdir, stat } from "fs/promises";
import { TestPathFilter } from "./test-path-filter.js";

export class RunManifest {
  static async init({
    locationsToRun,
    includeTestFilePatterns=['*.{test,spec}.*'],
    excludeTestPaths=['node_modules'],
  }) {
    let pathFilter = new TestPathFilter({ includeTestFilePatterns, excludeTestPaths });
    return new RunManifest({ testFiles: await discoverTestFiles(locationsToRun, pathFilter) });
  }

  constructor({ testFiles }) {
    this.testFiles = testFiles;
  }
}

async function discoverTestFiles(locations, pathFilter) {
  let files = new Set();

  for (let location of locations) {
    for (let file of await findFilesInLocation(path.resolve(location), pathFilter)) {
      files.add(file);
    }
  }

  return [...files].sort();
}

async function findFilesInLocation(locationPath, pathFilter) {
  let locationStats = await stat(locationPath);

  if (locationStats.isFile()) {
    return [locationPath];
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
