import { CompositeReporter } from "#reporters/composite-reporter";
import { FileDiscovery } from "#test-run/file-discovery/index";
import { runTests } from "#test-run/runtime/index";
import { Result } from "#utils/result";
import { MutationCase } from "./mutation-case.js";
import { MutationFileParser } from "./mutation-file-parser/index.js";
import { MutationReporter } from "./mutation-reporter.js";
import { MutationCaseResult, MutationRunResultBuilder } from "./mutation-run-result/index.js";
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
    let runResult = await this.#runMutations();
    await this.#buildReporter().onRunEnd(runResult);

    return runResult;
  }

  #buildReporter() {
    let { reporterContext, testRunnerConfig } = this.#config;
    let { reporters } = testRunnerConfig;
    let baselineReporter = new CompositeReporter(testRunnerConfig.reporterContext, { reporters });

    return new MutationReporter(reporterContext, { baselineReporter });
  }

  async #runMutations() {
    let runResultBuilder = new MutationRunResultBuilder();

    await Result.run(async unwrap => {
      let mutationCases = unwrap(await this.#buildMutationCases(runResultBuilder));
      let baselineRunResult = await this.#runBaseline(mutationCases);
      runResultBuilder.setBaselineRunResult(baselineRunResult);

      if (!baselineRunResult.success) {
        return;
      }

      for (let mutationCase of mutationCases) {
        runResultBuilder.addCaseResult(await this.#runMutationCase(mutationCase));
      }
    });

    return runResultBuilder.result;
  }

  #buildMutationCases(runResultBuilder) {
    let { rootDir } = this.#config;

    return Result.run(async unwrap => {
      let mutationCases = [];
      let mutationFiles = unwrap(
        await FileDiscovery.run(this.#config),
        errors => runResultBuilder.addErrors(errors)
      );

      for (let { file } of mutationFiles) {
        let parsedFile = unwrap(
          await MutationFileParser.parse(file, this.#config),
          errors => runResultBuilder.addFileErrors(file, errors)
        );

        for (let parsedCase of parsedFile.parsedCases) {
          let mutationCase = unwrap(
            await MutationCase.build({ parsedCase, parsedFile, rootDir }),
            errors => runResultBuilder.addCaseErrors(file, parsedCase.title, errors)
          );

          mutationCases.push(mutationCase);
        }
      }

      return mutationCases;
    });
  }

  async #runBaseline(mutationCases) {
    return await this.#runTestFiles(FileDiscovery.combine(mutationCases.flatMap(({ testFiles }) => testFiles)));
  }

  async #runMutationCase(mutationCase) {
    let { testFiles, sourceOverrides } = mutationCase;
    let runResult = await this.#runTestFiles(testFiles, { sourceOverrides });

    return new MutationCaseResult({ mutationCase, runResult });
  }

  async #runTestFiles(testFiles, { sourceOverrides }={}) {
    let { testRunnerConfig } = this.#config;
    let { runtimeConfig } = testRunnerConfig;

    return await runTests(testRunnerConfig.buildRunManifest(testFiles), { runtimeConfig, sourceOverrides });
  }
}
