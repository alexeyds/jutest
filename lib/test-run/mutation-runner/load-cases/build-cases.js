import path from "path";
import { readFile, realpath } from "fs/promises";
import { MutationCase } from "#test-run/mutation-runner/mutation-case";
import { Result } from "#utils/result";

export async function buildCases({ file, parsedCases, testFiles }, { rootDir }) {
  return Result.all(await Promise.all(
    parsedCases.map(parsedCase => buildCase(parsedCase, { file, rootDir, testFiles }))
  ));
}

async function buildCase({ title, mutations }, { file, rootDir, testFiles }) {
  let { value: sourceOverrides, errors } = await buildSourceOverrides(mutations, { rootDir });

  return Result.init({
    value: new MutationCase({ file, title, sourceOverrides, testFiles }),
    errors: errors.map(error => `Case "# ${title}": ${error}`),
  });
}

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
    return Result.failure([`can't read ${file}, ${error.code} (line ${lineNumber})`]);
  }
}

function applyEdit(source, { search, replace, lineNumber }, { file }) {
  let index = source.indexOf(search);

  if (index === -1) {
    return Result.failure([`search text was not found in ${file} (line ${lineNumber})`]);
  }

  if (index !== source.lastIndexOf(search)) {
    return Result.failure([`search text was found more than once in ${file} (line ${lineNumber})`]);
  }

  return Result.success(source.slice(0, index) + replace + source.slice(index + search.length));
}
