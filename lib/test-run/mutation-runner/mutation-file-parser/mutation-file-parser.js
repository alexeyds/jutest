import { readFile } from "fs/promises";
import { FileDiscovery } from "#test-run/file-discovery/index";
import { Result } from "#utils/result";
import { MutationSyntaxParser } from "./mutation-syntax-parser.js";

export let MutationFileParser = {
  async parse(file, { testRunnerConfig }) {
    let result = await Result.run(async unwrap => {
      let text = unwrap(await loadFile(file));
      let { parsedCases, testLocations } = unwrap(MutationSyntaxParser.parse(text));
      let discoveryResult = await FileDiscovery.run({ ...testRunnerConfig, locations: testLocations });
      let testFiles = unwrap(discoveryResult.mapErrors(message => ({ message })));

      return { file, parsedCases, testFiles };
    });

    return result.mapErrors(error => ({ file, ...error }));
  },
};

async function loadFile(file) {
  try {
    return Result.success(await readFile(file, 'utf8'));
  } catch(error) {
    return Result.failure([{ message: `Can't read the file (${error.code})` }]);
  }
}
