import path from "path";
import { discoverFilesToRun } from "#utils/discover-files-to-run/index";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

export let RunManifest = {
  async init({ rootDir, locationsToRun, includeTestFilePatterns, excludeTestPaths, includeTags={}, excludeTags={}, seed=null }) {
    let filesToRun = await discoverFilesToRun(locationsToRun, {
      rootDir,
      includePatterns: includeTestFilePatterns,
      excludePaths: excludeTestPaths,
    });

    return {
      testFiles: orderFiles(filesToRun.map(({ file }) => file), { rootDir, seed }),
      testLines: buildTestLines(filesToRun),
      includeTags,
      excludeTags,
      seed,
    };
  },
};

function orderFiles(files, { rootDir, seed }) {
  return seed === null ? files : shuffleBySeed(files, { seed, getKey: file => path.relative(rootDir, file) });
}

function buildTestLines(filesToRun) {
  let filesWithLines = filesToRun.filter(({ lines }) => lines.length > 0);
  return Object.fromEntries(filesWithLines.map(({ file, lines }) => [file, lines]));
}
