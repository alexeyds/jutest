import { runTests } from "#test-run/index";
import { CaseValidationError, MutationCase } from "./mutation-case/index.js";
import { MutationRunResult } from "./mutation-run-result/index.js";
import { MutationRunnerConfig } from "./mutation-runner-config.js";

export class MutationRunner {
  #config;

  static async init(config) {
    return new MutationRunner(config);
  }

  constructor(config) {
    this.#config = new MutationRunnerConfig(config);
  }

  async run() {
    let { casesText, rootDir } = this.#config;

    try {
      let cases = await MutationCase.init(casesText, { rootDir });
      return await this.#runCases(cases);
    } catch(error) {
      if (error instanceof CaseValidationError) {
        return { success: false };
      }

      throw error;
    }
  }

  async #runCases(cases) {
    let baselineRunResult = await this.#runBaseline(cases);
    let mutationRunResult = new MutationRunResult(baselineRunResult);

    if (baselineRunResult.success) {
      for (let mutationCase of cases) {
        mutationRunResult.addCaseResult(mutationCase, await this.#runCase(mutationCase));
      }
    }

    return mutationRunResult;
  }

  #runBaseline(cases) {
    let testFiles = [...new Set(cases.flatMap(MutationCase.listTestFiles))];
    return this.#runTests({ testFiles });
  }

  #runCase(mutationCase) {
    let testFiles = MutationCase.listTestFiles(mutationCase);
    let { sourceOverrides } = mutationCase;

    return this.#runTests({ testFiles }, { sourceOverrides });
  }

  #runTests(runManifest, { sourceOverrides }={}) {
    let { runtimeConfig } = this.#config;
    return runTests(runManifest, { runtimeConfig, sourceOverrides });
  }
}
