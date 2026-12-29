import { CaseValidationError } from "./case-validation-error.js";
import { LineReader } from "./line-reader.js";
import { Markers } from "./markers.js";

let MUTATE_LABEL = 'Mutate:';
let TEST_LABEL = 'Test:';
let TEST_NAME_PREFIX = '- ';

export function parseCase({ title, lineNumber, lines }) {
  assertValid(title !== null, 'missing "# title" before the case');

  let blocks = parseBlocks(new LineReader(lines, { precedingLineNumber: lineNumber }));
  let mutateBlocks = blocks.filter(({ label }) => label === MUTATE_LABEL);
  let testBlocks = blocks.filter(({ label }) => label === TEST_LABEL);

  assertValid(mutateBlocks.length > 0, `case has no "${MUTATE_LABEL}" blocks`);
  assertValid(testBlocks.length > 0, `case has no "${TEST_LABEL}" blocks`);

  return { title, mutations: mutateBlocks.flatMap(buildMutations), tests: testBlocks.map(buildTests) };
}

function parseBlocks(reader) {
  let blocks = [];
  let line;

  while ((line = reader.readNextContent()) !== null) {
    let { lineNumber } = reader;
    let currentBlock = blocks.at(-1);
    let label = [MUTATE_LABEL, TEST_LABEL].find(prefix => line.startsWith(prefix));

    if (label) {
      let file = line.slice(label.length).trim();
      assertValid(file !== '', `missing file path after "${label}" on line ${lineNumber}`);
      blocks.push({ label, file, lineNumber, items: [] });
    } else if (line === Markers.search) {
      assertValid(currentBlock?.label === MUTATE_LABEL, `search block on line ${lineNumber} should be under "${MUTATE_LABEL}"`);
      currentBlock.items.push(parseEdit(reader));
    } else if (line.startsWith(TEST_NAME_PREFIX)) {
      assertValid(currentBlock?.label === TEST_LABEL, `test name on line ${lineNumber} should be under "${TEST_LABEL}"`);
      currentBlock.items.push(line.slice(TEST_NAME_PREFIX.length).trim());
    } else {
      throw new CaseValidationError(`unexpected "${line}" on line ${lineNumber}`);
    }
  }

  return blocks;
}

function buildMutations({ file, lineNumber, items }) {
  assertValid(items.length > 0, `missing search blocks for ${file} on line ${lineNumber}`);
  return items.map(edit => ({ file, ...edit }));
}

function buildTests({ file, lineNumber, items }) {
  assertValid(items.length > 0, `missing test names for ${file} on line ${lineNumber}`);
  return { file, names: items };
}

function parseEdit(reader) {
  let { lineNumber } = reader;

  let search = reader.readUntilMarker(Markers.divider);
  assertValid(search !== null, `missing "${Markers.divider}" for the search block on line ${lineNumber}`);

  let replace = reader.readUntilMarker(Markers.replace);
  assertValid(replace !== null, `missing "${Markers.replace}" for the search block on line ${lineNumber}`);

  return { search, replace };
}

function assertValid(isValid, message) {
  if (!isValid) {
    throw new CaseValidationError(message);
  }
}
