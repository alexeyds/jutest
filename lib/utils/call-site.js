import { parseFrameLocation } from "#utils/parse-frame-location";
import { trimStackFrames } from "#utils/user-code-boundary";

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

  linesIn(file) {
    return trimStackFrames(this.frames.split('\n'))
      .map(frame => parseFrameLocation(frame))
      .filter(location => location?.file === file)
      .map(({ line }) => line);
  }

  attachTo(throwable) {
    if (!Error.isError(throwable)) {
      return throwable;
    }

    Object.defineProperty(throwable, 'stack', {
      get: () => this.#stackOf(throwable),
      set: value => { replaceStack(throwable, value); },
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
