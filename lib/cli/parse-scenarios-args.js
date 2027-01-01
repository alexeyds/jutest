import { parseOptions } from "./parse-options.js";

let OPTIONS = {
  'filter': { type: 'string', multiple: true },
  'help': { type: 'boolean', short: 'h' },
};

export function parseScenariosArgs(args) {
  let { values, positionals } = parseOptions(args, OPTIONS);
  let config = {};

  if (positionals.length > 0) {
    config.locations = positionals;
  }

  if (values.filter) {
    config.filters = values.filter;
  }

  return { config, isHelpRequested: values.help === true };
}
