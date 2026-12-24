import { CaseValidationError } from "./case-validation-error.js";
import { LineReader } from "./line-reader.js";
import { Markers } from "./markers.js";

let TEST_NAME_PREFIX = '- ';

export function parseCase({ title, lineNumber, lines }) {
  assertValid(title !== null, 'missing "# title" before the case');

  let sections = parseFileSections(new LineReader(lines, { precedingLineNumber: lineNumber }));
  let mutations = sections.flatMap(({ file, edits }) => edits.map(edit => ({ file, ...edit })));
  let tests = sections.filter(({ edits }) => edits.length === 0).map(({ file, names }) => ({ file, names }));

  assertValid(mutations.length > 0, "case has no mutations");
  assertValid(tests.length > 0, "case has no test files");

  return { title, mutations, tests };
}

function parseFileSections(reader) {
  let sections = [];
  let line;

  while ((line = reader.readNextContent()) !== null) {
    let { lineNumber } = reader;
    let section = sections.at(-1);

    if (line === Markers.search) {
      assertValid(section, `missing source file path before the search block on line ${lineNumber}`);
      assertValid(section.names.length === 0, `unexpected search block after test names on line ${lineNumber}`);
      section.edits.push(parseEdit(reader));
    } else if (line.startsWith(TEST_NAME_PREFIX)) {
      assertValid(section?.edits.length === 0, `missing test file path before the test name on line ${lineNumber}`);
      section.names.push(line.slice(TEST_NAME_PREFIX.length).trim());
    } else {
      assertValid(!Markers.isMarker(line), `unexpected "${line}" on line ${lineNumber}`);
      sections.push({ file: line, edits: [], names: [] });
    }
  }

  return sections;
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
