import { pathToFileURL } from "url";
import { jutest } from "jutest";
import { TestSuite } from "#jutest/test-suite/index";
import { RunManifest } from "./run-manifest.js";

export class Runtime {
  static async init(config) {
    return new Runtime(config);
  }

  constructor({ locationsToRun }) {
    this.locationsToRun = locationsToRun;
  }

  async run() {
    let { testFiles } = await RunManifest.init({ locationsToRun: this.locationsToRun });
    let tests = [];

    for (let file of testFiles) {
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
