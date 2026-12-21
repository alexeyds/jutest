import { styleText } from "node:util";

export class Output {
  #stream;

  static stderr() {
    return new Output(process.stderr);
  }

  constructor(stream) {
    this.#stream = stream;
  }

  write(text) {
    this.#stream.write(text);
  }

  style(format, text) {
    return styleText(format, text, { stream: this.#stream });
  }
}
