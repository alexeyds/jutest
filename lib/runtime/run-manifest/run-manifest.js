import path from "path";
import { readdir, stat } from "fs/promises";
import { TestPathFilter } from "./test-path-filter.js";

export class RunManifest {
  static async init({
    rootDir,
    locationsToRun,
    includeTestFilePatterns=['*.{test,spec}.*'],
    excludeTestPaths=['node_modules'],
  }) {
    let locationPaths = locationsToRun.map(location => path.resolve(rootDir, location));
    let pathFilter = new TestPathFilter({ rootDir, includeTestFilePatterns, excludeTestPaths });

    return new RunManifest({ testFiles: await discoverTestFiles(locationPaths, pathFilter) });
  }

  constructor({ testFiles }) {
    this.testFiles = testFiles;
  }
}

async function discoverTestFiles(locationPaths, pathFilter) {
  let files = new Set();

  for (let locationPath of locationPaths) {
    for (let file of await findFilesInLocation(locationPath, pathFilter)) {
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
