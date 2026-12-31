import { parseArgs } from "node:util";

export class RunArgsError extends Error {}

export function parseOptions(args, options) {
  try {
    return parseArgs({ args, options, allowPositionals: true });
  } catch(error) {
    throw new RunArgsError(error.message, { cause: error });
  }
}
