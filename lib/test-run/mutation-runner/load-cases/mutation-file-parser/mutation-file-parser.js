import { Result } from "#utils/result";
import { Markers, SearchBlock } from "./search-block.js";

let TITLE_PREFIX = '# ';
let TESTS_LABEL = 'Tests:';
let TEST_PREFIX = '- ';
let MUTATE_LABEL = 'Mutate:';

export class MutationFileParser {
  #tests = null;
  #cases = [];
  #searchBlock = null;
  #lineNumber = 0;
  #error = null;

  static parse(text) {
    let parser = new MutationFileParser();

    for (let line of text.split(/\r?\n/)) {
      parser.#next(line);

      if (parser.#error) {
        break;
      }
    }

    return parser.#finish();
  }

  #next(line) {
    this.#lineNumber++;

    if (this.#searchBlock) {
      this.#continueSearchBlock(line);
    } else {
      this.#startEntry(line.trim());
    }
  }

  #finish() {
    if (!this.#error && this.#searchBlock) {
      this.#failSearchBlock();
    }

    if (this.#error) {
      return Result.failure([this.#error]);
    }

    let tests = this.#tests ?? [];
    let cases = this.#cases;

    return Result.init({ value: { tests, cases }, errors: findStructureErrors({ tests, cases }) });
  }

  #startEntry(line) {
    if (line === '') {
      return;
    } else if (line.startsWith(TITLE_PREFIX)) {
      this.#addCase(line.slice(TITLE_PREFIX.length).trim());
    } else if (line === TESTS_LABEL) {
      this.#startTests();
    } else if (line.startsWith(TEST_PREFIX)) {
      this.#addTest(line.slice(TEST_PREFIX.length).trim());
    } else if (line.startsWith(MUTATE_LABEL)) {
      this.#addMutation(line.slice(MUTATE_LABEL.length).trim());
    } else if (line === Markers.search) {
      this.#startSearchBlock();
    } else {
      this.#fail(`unexpected "${line}"`);
    }
  }

  #startTests() {
    if (this.#cases.length > 0) {
      this.#fail(`"${TESTS_LABEL}" should be above the first case`);
    } else if (this.#tests) {
      this.#fail(`"${TESTS_LABEL}" can only be used once`);
    } else {
      this.#tests = [];
    }
  }

  #addTest(text) {
    if (!this.#tests || this.#cases.length > 0) {
      this.#fail(`"${TEST_PREFIX}${text}" should be under "${TESTS_LABEL}"`);
    } else {
      this.#tests.push({ text, lineNumber: this.#lineNumber });
    }
  }

  #addCase(title) {
    this.#cases.push({ title, lineNumber: this.#lineNumber, mutations: [] });
  }

  #addMutation(file) {
    if (!this.#currentCase) {
      this.#fail(`"${MUTATE_LABEL}" should be under a "# title"`);
    } else if (file === '') {
      this.#fail(`missing file path after "${MUTATE_LABEL}"`);
    } else {
      this.#currentCase.mutations.push({ file, lineNumber: this.#lineNumber, edits: [] });
    }
  }

  #startSearchBlock() {
    if (!this.#currentMutation) {
      this.#fail(`search block should be under "${MUTATE_LABEL}"`);
    } else {
      this.#searchBlock = new SearchBlock({ lineNumber: this.#lineNumber });
    }
  }

  #continueSearchBlock(line) {
    this.#searchBlock.next(line);

    if (this.#searchBlock.isInterrupted) {
      this.#failSearchBlock();
    } else if (this.#searchBlock.isFinished) {
      this.#currentMutation.edits.push(this.#searchBlock.edit);
      this.#searchBlock = null;
    }
  }

  #failSearchBlock() {
    let { missingMarker, lineNumber } = this.#searchBlock;
    this.#fail(`search block is missing "${missingMarker}"`, { lineNumber });
  }

  #fail(reason, { lineNumber=this.#lineNumber }={}) {
    this.#error = `Invalid syntax: ${reason} (line ${lineNumber})`;
  }

  get #currentCase() {
    return this.#cases.at(-1);
  }

  get #currentMutation() {
    return this.#currentCase?.mutations.at(-1);
  }
}

function findStructureErrors({ tests, cases }) {
  return [
    ...(tests.length === 0 ? [`No tests are listed, add them under "${TESTS_LABEL}"`] : []),
    ...(cases.length === 0 ? ["File has no cases"] : []),
    ...findDuplicateTitles(cases),
    ...cases.flatMap(findCaseErrors),
  ];
}

function findDuplicateTitles(cases) {
  let casesByTitle = Map.groupBy(cases, ({ title }) => title);

  return [...casesByTitle]
    .filter(([, sameTitleCases]) => sameTitleCases.length > 1)
    .map(([title, sameTitleCases]) => {
      let lineNumbers = sameTitleCases.map(({ lineNumber }) => lineNumber);
      return `Duplicate case title: "${TITLE_PREFIX}${title}" (lines ${lineNumbers.join(', ')})`;
    });
}

function findCaseErrors({ title, lineNumber, mutations }) {
  let caseName = `Case "${TITLE_PREFIX}${title}"`;

  if (mutations.length === 0) {
    return [`${caseName} has no mutations (line ${lineNumber})`];
  }

  return mutations.flatMap(findMutationErrors).map(error => `${caseName} ${error}`);
}

function findMutationErrors({ file, lineNumber, edits }) {
  if (edits.length === 0) {
    return [`has no search blocks for ${file} (line ${lineNumber})`];
  }

  return edits.flatMap(edit => findEditErrors(edit, { file }));
}

function findEditErrors({ search, replace, lineNumber }, { file }) {
  if (search === '') {
    return [`has empty search text for ${file} (line ${lineNumber})`];
  } else if (search === replace) {
    return [`has the same search and replace texts for ${file} (line ${lineNumber})`];
  } else {
    return [];
  }
}
