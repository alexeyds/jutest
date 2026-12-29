export let Markers = {
  search: '<<<<<<< SEARCH',
  divider: '=======',
  replace: '>>>>>>> REPLACE',
};

export class SearchBlock {
  #searchLines = [];
  #replaceLines = [];
  #expectedMarker = Markers.divider;
  #isInterrupted = false;

  constructor({ lineNumber }) {
    this.lineNumber = lineNumber;
  }

  next(line) {
    let content = line.trimEnd();

    if (content === this.#expectedMarker) {
      this.#expectedMarker = content === Markers.divider ? Markers.replace : null;
    } else if (Object.values(Markers).includes(content)) {
      this.#isInterrupted = true;
    } else {
      this.#currentLines.push(line);
    }
  }

  get isFinished() {
    return this.#expectedMarker === null;
  }

  get isInterrupted() {
    return this.#isInterrupted;
  }

  get missingMarker() {
    return this.#expectedMarker;
  }

  get edit() {
    return {
      search: this.#searchLines.join('\n'),
      replace: this.#replaceLines.join('\n'),
      lineNumber: this.lineNumber,
    };
  }

  get #currentLines() {
    return this.#expectedMarker === Markers.divider ? this.#searchLines : this.#replaceLines;
  }
}
