import path from "path";
import { discoverFilesToRun } from "#test-run/discovery/discover-files-to-run/index";
import { Result } from "#utils/result";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

export let RunManifest = {
  init({ rootDir, locations, includeTestFilePatterns, excludeTestPaths, includeTags={}, excludeTags={}, seed=null }) {
    return Result.run(async unwrap => {
      let filesToRun = unwrap(await discoverFilesToRun(locations, {
        rootDir,
        includePatterns: includeTestFilePatterns,
        excludePaths: excludeTestPaths,
      }));

      if (filesToRun.length === 0) {
        unwrap(Result.failure([presentMissingFiles(locations)]));
      }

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

function presentMissingFiles(locations) {
  return locations.length > 0 ? `No test files were found in ${locations.join(', ')}` : "No test locations were given";
}

function orderFiles(files, { rootDir, seed }) {
  return seed === null ? files : shuffleBySeed(files, { seed, getKey: file => path.relative(rootDir, file) });
}

function buildTestLines(filesToRun) {
  let filesWithLines = filesToRun.filter(({ lines }) => lines.length > 0);
  return Object.fromEntries(filesWithLines.map(({ file, lines }) => [file, lines]));
}
