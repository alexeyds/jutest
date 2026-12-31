import path from "path";
import { FileDiscovery } from "#file-discovery/index";
import { Result } from "#utils/result";
import { filterExamples } from "./filter-examples.js";

let EXTENSION_PATTERN = /(\.example)?\.\w+$/;

export function findExamples({ rootDir, locations, includeFilePatterns, excludePaths, words }) {
  return Result.run(async unwrap => {
    let files = unwrap(await FileDiscovery.run({ rootDir, locations, includeFilePatterns, excludePaths }));
    let namesDirectory = locations.length === 1 ? path.resolve(rootDir, locations[0]) : rootDir;
    let examples = files.map(({ file }) => buildExample(file, { rootDir, namesDirectory }));
    let matchingExamples = filterExamples(examples, { words: words.map(normalizeWord), getText: ({ path }) => path });

    if (matchingExamples.length === 0) {
      unwrap(Result.failure([`No examples match "${words.join(' ')}"`]));
    }

    return matchingExamples;
  });
}

function buildExample(file, { rootDir, namesDirectory }) {
  let nameWithExtension = path.relative(namesDirectory, file) || path.basename(file);
  return { name: nameWithExtension.replace(EXTENSION_PATTERN, ''), path: path.relative(rootDir, file) };
}

function normalizeWord(word) {
  return word.replace(/^\.\//, '');
}
