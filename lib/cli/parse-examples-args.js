import { parseOptions } from "./parse-options.js";

let OPTIONS = {
  'help': { type: 'boolean', short: 'h' },
};

export function parseExamplesArgs(args) {
  let { values, positionals } = parseOptions(args, OPTIONS);
  return { config: { words: positionals }, isHelpRequested: values.help === true };
}
