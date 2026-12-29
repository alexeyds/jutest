import path from "path";
import { readFile } from "fs/promises";
import { Result } from "#utils/result";
import { buildCases } from "./build-cases.js";
import { MutationFileParser } from "./mutation-file-parser/index.js";

export async function loadCases(files, { rootDir }) {
  let results = await Promise.all(files.map(file => loadFileCases(file, { rootDir })));
  return Result.run(unwrap => unwrap(Result.all(results)).flat());
}

async function loadFileCases(file, { rootDir }) {
  let { value, errors } = await Result.run(async unwrap => {
    let text = unwrap(await loadFile(path.resolve(rootDir, file)));
    let parsedFile = unwrap(MutationFileParser.parse(text));

    return unwrap(await buildCases(parsedFile, { file, rootDir }));
  });

  return Result.init({ value, errors: errors.map(details => ({ file, details })) });
}

async function loadFile(file) {
  try {
    return Result.success(await readFile(file, 'utf8'));
  } catch(error) {
    return Result.failure([`Can't read the file (${error.code})`]);
  }
}
