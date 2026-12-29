import { parseArgs } from "node:util";
import { OrderTypes } from "#test-run/test-runner/order-types";

let OPTIONS = {
  'tags': { type: 'string', multiple: true },
  'exclude-tags': { type: 'string', multiple: true },
  'order': { type: 'string' },
  'seed': { type: 'string' },
  'help': { type: 'boolean', short: 'h' },
};

export class RunArgsError extends Error {}

export function parseRunArgs(args) {
  let { values, positionals } = parseOptions(args);
  let config = {};

  if (positionals.length > 0) {
    config.locations = positionals;
  }

  if (values.tags) {
    config.includeTags = parseTags(values.tags);
  }

  if (values['exclude-tags']) {
    config.excludeTags = parseTags(values['exclude-tags']);
  }

  if (values.seed !== undefined) {
    config.seed = parseSeed(values.seed);
    config.order = OrderTypes.random;
  }

  if (values.order !== undefined) {
    config.order = parseOrder(values.order);
  }

  return { config, isHelpRequested: values.help === true };
}

function parseOptions(args) {
  try {
    return parseArgs({ args, options: OPTIONS, allowPositionals: true });
  } catch(error) {
    throw new RunArgsError(error.message, { cause: error });
  }
}

function parseTags(tags) {
  let valuesByName = Map.groupBy(tags.map(parseTag), ({ name }) => name);

  return Object.fromEntries([...valuesByName].map(([name, parsedTags]) => {
    let values = parsedTags.map(({ value }) => value);
    return [name, values.length > 1 ? values : values[0]];
  }));
}

function parseTag(tag) {
  let [name, ...valueParts] = tag.split('=');
  return { name, value: valueParts.length > 0 ? valueParts.join('=') : true };
}

function parseSeed(seed) {
  if (!/^\d+$/.test(seed)) {
    throw new RunArgsError(`Seed must be a number, got "${seed}"`);
  }

  return Number(seed);
}

function parseOrder(order) {
  let orderTypes = Object.values(OrderTypes);

  if (!orderTypes.includes(order)) {
    throw new RunArgsError(`Order must be one of: ${orderTypes.join(', ')}, got "${order}"`);
  }

  return order;
}
