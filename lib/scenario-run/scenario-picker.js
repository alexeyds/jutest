import { filterScenarios } from "./filter-scenarios.js";

let MAX_VISIBLE_SCENARIOS = 10;
let LINES_AROUND_SCENARIOS = 5;
let HINT = "↑↓ select, Enter run, type to filter, Esc quit";

export class ScenarioPicker {
  #scenarios;
  #filter = '';
  #selectedIndex = 0;

  constructor(scenarios) {
    this.#scenarios = scenarios;
  }

  get selectedScenario() {
    return this.#matchingScenarios[this.#selectedIndex] ?? null;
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
    let matchingScenarios = this.#matchingScenarios;
    let visibleCount = Math.max(1, Math.min(MAX_VISIBLE_SCENARIOS, rows - LINES_AROUND_SCENARIOS));
    let lastStart = Math.max(0, matchingScenarios.length - visibleCount);
    let start = Math.min(lastStart, Math.max(0, this.#selectedIndex - Math.floor(visibleCount / 2)));
    let visibleScenarios = matchingScenarios.slice(start, start + visibleCount);
    let cut = line => line.slice(0, columns - 1);

    let scenarioLines = visibleScenarios.map((scenario, index) => {
      return start + index === this.#selectedIndex
        ? output.style('cyan', cut(`  > ${scenario.name}`))
        : cut(`    ${scenario.name}`);
    });

    let hiddenCount = matchingScenarios.length - visibleScenarios.length;

    return [
      cut(`Scenarios: ${this.#filter}█`),
      '',
      ...(scenarioLines.length > 0 ? scenarioLines : [cut("    no matches")]),
      '',
      cut(hiddenCount > 0 ? `${HINT} (${hiddenCount} more)` : HINT),
    ].join('\n');
  }

  get #matchingScenarios() {
    return filterScenarios(this.#scenarios, [this.#filter]);
  }

  #moveSelection(offset) {
    let count = this.#matchingScenarios.length;
    this.#selectedIndex = count === 0 ? 0 : (this.#selectedIndex + offset + count) % count;
  }

  #changeFilter(filter) {
    this.#filter = filter;
    this.#selectedIndex = 0;
  }
}
