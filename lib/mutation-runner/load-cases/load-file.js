import { readFile } from "fs/promises";
import { Result } from "#utils/result";

export async function loadFile(file) {
  try {
    return Result.success(await readFile(file, 'utf8'));
  } catch(error) {
    return Result.failure([`Can't read the file (${error.code})`]);
  }
}
