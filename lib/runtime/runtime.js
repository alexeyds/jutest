import path from "path";
import { glob, stat } from "fs/promises";
import { pathToFileURL } from "url";
import { jutest } from "jutest";
import { TestSuite } from "#jutest/test-suite/index";

export class Runtime {
  static async init(config) {
    return new Runtime(config);
  }

  constructor({ locationsToRun }) {
    this.locationsToRun = locationsToRun;
  }

  async run() {
    let files = await discoverFiles(this.locationsToRun);
    let tests = [];

    for (let file of files) {
      await import(pathToFileURL(file));
      tests.push(...await TestSuite.composeSpecs(jutest.specsRegistry.drain()));
    }

    for (let test of tests) {
      let result = await test.run();
      console.log(`${test.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}

async function discoverFiles(locations) {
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
