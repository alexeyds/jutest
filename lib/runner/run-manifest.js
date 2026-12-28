import path from "path";
import { discoverFilesToRun } from "#utils/discover-files-to-run/index";
import { Result } from "#utils/result";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

export let RunManifest = {
  init({ rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths, includeTags={}, excludeTags={}, seed=null }) {
    return Result.run(async unwrap => {
      let filesToRun = unwrap(await discoverFilesToRun(locationsToRun, {
        rootDir,
        includePatterns: includeTestFilePatterns,
        excludePaths: excludeTestPaths,
      }));

      return {
        testFiles: orderFiles(filesToRun.map(({ file }) => file), { rootDir, seed }),
        testLines: buildTestLines(filesToRun),
        includeTags,
        excludeTags,
        seed,
      };
    });
  },

  empty() {
    return { testFiles: [], testLines: {}, includeTags: {}, excludeTags: {}, seed: null };
  },
};

function orderFiles(files, { rootDir, seed }) {
  return seed === null ? files : shuffleBySeed(files, { seed, getKey: file => path.relative(rootDir, file) });
}

function buildTestLines(filesToRun) {
  let filesWithLines = filesToRun.filter(({ lines }) => lines.length > 0);
  return Object.fromEntries(filesWithLines.map(({ file, lines }) => [file, lines]));
}
