import { filterExamples } from "./filter-examples.js";

let MAX_VISIBLE_EXAMPLES = 10;
let LINES_AROUND_EXAMPLES = 5;
let HINT = "↑↓ select, Enter run, type to filter, Esc quit";

export class ExamplePicker {
  #examples;
  #filter = '';
  #selectedIndex = 0;

  constructor(examples) {
    this.#examples = examples;
  }

  get selectedExample() {
    return this.#matchingExamples[this.#selectedIndex] ?? null;
  }

  selectNext() {
    this.#moveSelection(1);
  }

  selectPrevious() {
    this.#moveSelection(-1);
  }

  addToFilter(text) {
    this.#changeFilter(this.#filter + text);
  }

  removeFromFilter() {
    this.#changeFilter(this.#filter.slice(0, -1));
  }

  present({ columns, rows, output }) {
    let matchingExamples = this.#matchingExamples;
    let visibleCount = Math.max(1, Math.min(MAX_VISIBLE_EXAMPLES, rows - LINES_AROUND_EXAMPLES));
    let lastStart = Math.max(0, matchingExamples.length - visibleCount);
    let start = Math.min(lastStart, Math.max(0, this.#selectedIndex - Math.floor(visibleCount / 2)));
    let visibleExamples = matchingExamples.slice(start, start + visibleCount);
    let cut = line => line.slice(0, columns - 1);

    let exampleLines = visibleExamples.map((example, index) => {
      return start + index === this.#selectedIndex
        ? output.style('cyan', cut(`  > ${example.name}`))
        : cut(`    ${example.name}`);
    });

    let hiddenCount = matchingExamples.length - visibleExamples.length;

    return [
      cut(`Examples: ${this.#filter}█`),
      '',
      ...(exampleLines.length > 0 ? exampleLines : [cut("    no matches")]),
      '',
      cut(hiddenCount > 0 ? `${HINT} (${hiddenCount} more)` : HINT),
    ].join('\n');
  }

  get #matchingExamples() {
    return filterExamples(this.#examples, { words: this.#filter.split(' '), getText: ({ name }) => name });
  }

  #moveSelection(offset) {
    let count = this.#matchingExamples.length;
    this.#selectedIndex = count === 0 ? 0 : (this.#selectedIndex + offset + count) % count;
  }

  #changeFilter(filter) {
    this.#filter = filter;
    this.#selectedIndex = 0;
  }
}
