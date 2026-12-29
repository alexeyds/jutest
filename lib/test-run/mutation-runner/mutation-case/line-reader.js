import { Markers } from "./markers.js";

export class LineReader {
  #lines;
  #precedingLineNumber;
  #position = 0;

  constructor(lines, { precedingLineNumber=0 }={}) {
    this.#lines = lines;
    this.#precedingLineNumber = precedingLineNumber;
  }

  get lineNumber() {
    return this.#precedingLineNumber + this.#position;
  }

  readNextContent() {
    while (this.#position < this.#lines.length) {
      let line = this.#lines[this.#position++].trim();

      if (line !== '') {
        return line;
      }
    }

    return null;
  }

  readUntilMarker(marker) {
    let start = this.#position;
    let end = this.#lines.findIndex((line, index) => index >= start && Markers.isMarker(line.trim()));

    if (end === -1 || this.#lines[end].trim() !== marker) {
      return null;
    }

    this.#position = end + 1;

    return this.#lines.slice(start, end).join('\n');
  }
}
