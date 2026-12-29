import { readFile } from "fs/promises";
import { FileDiscovery } from "#test-run/file-discovery/index";
import { Result } from "#utils/result";
import { MutationSyntaxParser } from "./mutation-syntax-parser.js";

export let MutationFileParser = {
  parse(file, { testRunnerConfig }) {
    return Result.run(async unwrap => {
      let text = unwrap(await loadFile(file));
      let { parsedCases, testLocations } = unwrap(MutationSyntaxParser.parse(text));
      let testFiles = unwrap(await FileDiscovery.run({ ...testRunnerConfig, locations: testLocations }));

      return { file, parsedCases, testFiles };
    });
  },
};

async function loadFile(file) {
  try {
    return Result.success(await readFile(file, 'utf8'));
  } catch(error) {
    return Result.failure([`Can't read the file (${error.code})`]);
  }
}
