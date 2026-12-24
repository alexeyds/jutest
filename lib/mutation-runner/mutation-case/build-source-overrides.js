import { readFile, realpath } from "fs/promises";
import { CaseValidationError } from "./case-validation-error.js";

export async function buildSourceOverrides(mutations) {
  let sourceOverrides = {};

  for (let { file, search, replace } of mutations) {
    let { loadedPath, source } = await readSource(file);
    let currentSource = sourceOverrides[loadedPath] ?? source;

    sourceOverrides[loadedPath] = replaceOnce(currentSource, { file, search, replace });
  }

  return sourceOverrides;
}

async function readSource(file) {
  try {
    let loadedPath = await realpath(file);
    return { loadedPath, source: await readFile(loadedPath, 'utf8') };
  } catch(error) {
    throw new CaseValidationError(`Can't read ${file} (${error.code})`, { cause: error });
  }
}

function replaceOnce(source, { file, search, replace }) {
  if (search === '') {
    throw new CaseValidationError(`Search text for ${file} is empty`);
  }

  if (search === replace) {
    throw new CaseValidationError(`Search and replace texts for ${file} are the same`);
  }

  let index = source.indexOf(search);

  if (index === -1) {
    throw new CaseValidationError(`Search text was not found in ${file}`);
  }

  if (index !== source.lastIndexOf(search)) {
    throw new CaseValidationError(`Search text was found more than once in ${file}`);
  }

  return source.slice(0, index) + replace + source.slice(index + search.length);
}
