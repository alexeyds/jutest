import { FileDiscovery } from "#test-run/file-discovery/index";
import { Result } from "#utils/result";
import { buildCases } from "./build-cases.js";
import { MutationFileParser } from "./mutation-file-parser/index.js";

export function loadCases(mutationRunnerConfig) {
  return Result.run(async unwrap => {
    let files = unwrap(await findFiles(mutationRunnerConfig));
    let results = await Promise.all(files.map(({ file }) => loadFileCases(file, mutationRunnerConfig)));

    return unwrap(Result.all(results)).flat();
  });
}

async function findFiles(mutationRunnerConfig) {
  let { value, errors } = await FileDiscovery.run(mutationRunnerConfig);
  return Result.init({ value, errors: errors.map(details => ({ file: null, details })) });
}

async function loadFileCases(file, mutationRunnerConfig) {
  let { value, errors } = await Result.run(async unwrap => {
    let parsedFile = unwrap(await MutationFileParser.parse(file, mutationRunnerConfig));
    return unwrap(await buildCases(parsedFile, mutationRunnerConfig));
  });

  return Result.init({ value, errors: errors.map(details => ({ file, details })) });
}
