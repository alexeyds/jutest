import { readFile } from "fs/promises";
import { FileDiscovery } from "#test-run/file-discovery/index";
import { Result } from "#utils/result";
import { MutationSyntaxParser } from "./mutation-syntax-parser.js";

export let MutationFileParser = {
  async parse(file, { testRunnerConfig }) {
    let result = await Result.run(async unwrap => {
      let text = unwrap(await loadFile(file));
      let { parsedCases, testLocations } = unwrap(MutationSyntaxParser.parse(text));
      let testFiles = unwrap(await findTestFiles(testLocations, { testRunnerConfig }));

      return { file, parsedCases, testFiles };
    });

    return result.mapErrors(error => ({ file, ...error }));
  },
};

function findTestFiles(testLocations, { testRunnerConfig }) {
  return Result.run(async unwrap => {
    let results = await Promise.all(testLocations.map(async ({ location, lineNumber }) => {
      let discoveryResult = await FileDiscovery.run({ ...testRunnerConfig, locations: [location] });
      return discoveryResult.mapErrors(message => ({ lineNumber, message }));
    }));

    return FileDiscovery.combine(unwrap(Result.all(results)).flat());
  });
}

async function loadFile(file) {
  try {
    return Result.success(await readFile(file, 'utf8'));
  } catch(error) {
    return Result.failure([{ message: `Can't read the file (${error.code})` }]);
  }
}
