import path from "path";
import { glob, stat } from "fs/promises";

export class RunManifest {
  static async init({ locationsToRun }) {
    return new RunManifest({ testFiles: await discoverTestFiles(locationsToRun) });
  }

  constructor({ testFiles }) {
    this.testFiles = testFiles;
  }
}

async function discoverTestFiles(locations) {
  let files = new Set();

  for (let location of locations) {
    for (let file of await findFilesInLocation(location)) {
      files.add(file);
    }
  }

  return [...files].sort();
}

async function findFilesInLocation(location) {
  let locationPath = path.resolve(location);
  let locationStats = await stat(locationPath);

  if (locationStats.isFile()) {
    return [locationPath];
  }

  let files = [];

  for await (let entry of glob('**/*', { cwd: locationPath, withFileTypes: true })) {
    if (entry.isFile()) {
      files.push(path.resolve(locationPath, entry.parentPath, entry.name));
    }
  }

  return files;
}
