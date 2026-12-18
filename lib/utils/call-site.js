import { fileURLToPath } from "url";

export class CallSite {
  #trace = {};

  constructor(callee=CallSite) {
    Error.captureStackTrace(this.#trace, callee);
  }

  get frames() {
    return this.#trace.stack.split('\n').slice(1).join('\n');
  }

  get location() {
    let [firstFrame] = this.frames.split('\n');
    return parseFrameLocation(firstFrame);
  }

  attachTo(throwable) {
    if (!Error.isError(throwable)) {
      return throwable;
    }

    Object.defineProperty(throwable, 'stack', {
      get: () => this.#stackOf(throwable),
      set: value => replaceStack(throwable, value),
      enumerable: false,
      configurable: true,
    });

    return throwable;
  }

  #stackOf(error) {
    let { frames } = this;
    let header = error.toString();

    return frames ? `${header}\n${frames}` : header;
  }
}

function replaceStack(error, stack) {
  Object.defineProperty(error, 'stack', {
    value: stack,
    writable: true,
    enumerable: false,
    configurable: true,
  });
}

function parseFrameLocation(frame) {
  let match = frame.match(/(?:\(|at )(?<path>[^()]+?):(?<line>\d+):(?<column>\d+)\)?$/);

  if (!match) {
    return null;
  }

  let { path, line, column } = match.groups;

  return {
    file: path.startsWith('file://') ? fileURLToPath(path) : path,
    line: Number(line),
    column: Number(column),
  };
}
