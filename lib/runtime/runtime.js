import path from "path";
import { pathToFileURL } from "url";
import { SpecsRegistry } from "#specs-registry";

export class Runtime {
  static async init(config) {
    SpecsRegistry.attachGlobally();
    return new Runtime(config);
  }

  constructor({ files }) {
    this.files = files;
  }

  async run() {
    for (let file of this.files) {
      await import(pathToFileURL(path.resolve(file)));
    }

    for (let test of SpecsRegistry.global.tests) {
      let result = await test.run();
      console.log(`${test.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}
