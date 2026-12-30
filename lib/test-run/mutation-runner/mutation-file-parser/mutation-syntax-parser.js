import { Result } from "#utils/result";
import { Markers, SearchBlock } from "./search-block.js";

let TITLE_PREFIX = '# ';
let TESTS_LABEL = 'Tests:';
let TEST_PREFIX = '- ';
let MUTATE_LABEL = 'Mutate:';

export class MutationSyntaxParser {
  #testLocations = null;
  #parsedCases = [];
  #searchBlock = null;
  #lineNumber = 0;
  #error = null;

  static parse(text) {
    let parser = new MutationSyntaxParser();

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

    let parsedFile = { testLocations: this.#testLocations ?? [], parsedCases: this.#parsedCases };
    return Result.init({ value: parsedFile, errors: findStructureErrors(parsedFile) });
  }

  #startEntry(line) {
    if (line === '') {
      return;
    } else if (line.startsWith(TITLE_PREFIX)) {
      this.#addCase(line.slice(TITLE_PREFIX.length).trim());
    } else if (line === TESTS_LABEL) {
      this.#startTests();
    } else if (line.startsWith(TEST_PREFIX)) {
      this.#addTestLocation(line.slice(TEST_PREFIX.length).trim());
    } else if (line.startsWith(MUTATE_LABEL)) {
      this.#addMutation(line.slice(MUTATE_LABEL.length).trim());
    } else if (line === Markers.search) {
      this.#startSearchBlock();
    } else {
      this.#fail(`unexpected "${line}"`);
    }
  }

  #startTests() {
    if (this.#parsedCases.length > 0) {
      this.#fail(`"${TESTS_LABEL}" should be above the first case`);
    } else if (this.#testLocations) {
      this.#fail(`"${TESTS_LABEL}" can only be used once`);
    } else {
      this.#testLocations = [];
    }
  }

  #addTestLocation(location) {
    if (!this.#testLocations || this.#parsedCases.length > 0) {
      this.#fail(`"${TEST_PREFIX}${location}" should be under "${TESTS_LABEL}"`);
    } else {
      this.#testLocations.push({ location, lineNumber: this.#lineNumber });
    }
  }

  #addCase(title) {
    this.#parsedCases.push({ title, lineNumber: this.#lineNumber, mutations: [] });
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
    this.#error = { lineNumber, message: `Invalid syntax: ${reason}` };
  }

  get #currentCase() {
    return this.#parsedCases.at(-1);
  }

  get #currentMutation() {
    return this.#currentCase?.mutations.at(-1);
  }
}

function findStructureErrors({ testLocations, parsedCases }) {
  return [
    ...(testLocations.length === 0 ? [{ message: `No tests are listed, add them under "${TESTS_LABEL}"` }] : []),
    ...(parsedCases.length === 0 ? [{ message: "File has no cases" }] : []),
    ...findDuplicateTitles(parsedCases),
    ...parsedCases.flatMap(findCaseErrors),
  ];
}

function findDuplicateTitles(parsedCases) {
  let casesByTitle = Map.groupBy(parsedCases, ({ title }) => title);

  return [...casesByTitle.values()].flatMap(([firstCase, ...repeatedCases]) => {
    let message = `Duplicate case title "${firstCase.title}", first used on line ${firstCase.lineNumber}`;
    return repeatedCases.map(({ lineNumber }) => ({ lineNumber, message }));
  });
}

function findCaseErrors({ title, lineNumber, mutations }) {
  if (mutations.length === 0) {
    return [{ caseTitle: title, lineNumber, message: "case has no mutations" }];
  }

  return mutations.flatMap(findMutationErrors).map(error => ({ caseTitle: title, ...error }));
}

function findMutationErrors({ file, lineNumber, edits }) {
  if (edits.length === 0) {
    return [{ lineNumber, message: `no search blocks for ${file}` }];
  }

  return edits.flatMap(edit => findEditErrors(edit, { file }));
}

function findEditErrors({ search, replace, lineNumber }, { file }) {
  if (search === '') {
    return [{ lineNumber, message: `search text for ${file} is empty` }];
  } else if (search === replace) {
    return [{ lineNumber, message: `search and replace texts for ${file} are the same` }];
  } else {
    return [];
  }
}
