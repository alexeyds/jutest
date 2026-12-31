import path from "path";
import { readFile, realpath } from "fs/promises";
import { Result } from "#utils/result";

export let MutationCase = {
  build({ parsedCase, parsedFile, rootDir }) {
    return Result.run(async unwrap => {
      let { title, lineNumber, mutations } = parsedCase;
      let { file, testFiles, parsedCases } = parsedFile;
      let overridesResult = await buildSourceOverrides(mutations, { rootDir });
      let sourceOverrides = unwrap(overridesResult.mapErrors(error => ({ file, caseTitle: title, ...error })));

      return { file, title, lineNumber, sourceOverrides, testFiles, fileCaseCount: parsedCases.length };
    });
  },
};

function buildSourceOverrides(mutations, { rootDir }) {
  return Result.run(async unwrap => {
    let sourceOverrides = {};

    for (let mutation of mutations) {
      let { loadedPath, source } = unwrap(await readSource(mutation, { rootDir }));

      sourceOverrides[loadedPath] = mutation.edits.reduce(
        (currentSource, edit) => unwrap(applyEdit(currentSource, edit, mutation)),
        sourceOverrides[loadedPath] ?? source
      );
    }

    return sourceOverrides;
  });
}

async function readSource({ file, lineNumber }, { rootDir }) {
  try {
    let loadedPath = await realpath(path.resolve(rootDir, file));
    return Result.success({ loadedPath, source: await readFile(loadedPath, 'utf8') });
  } catch(error) {
    return Result.failure([{ lineNumber, message: `can't read ${file} (${error.code})` }]);
  }
}

function applyEdit(source, { search, replace, lineNumber }, { file }) {
  let index = source.indexOf(search);

  if (index === -1) {
    return Result.failure([{ lineNumber, message: `search text was not found in ${file}` }]);
  }

  if (index !== source.lastIndexOf(search)) {
    return Result.failure([{ lineNumber, message: `search text was found more than once in ${file}` }]);
  }

  return Result.success(source.slice(0, index) + replace + source.slice(index + search.length));
}
