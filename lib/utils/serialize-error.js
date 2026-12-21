import { inspect } from "node:util";
import { trimStackFrames } from "#utils/user-code-boundary";

let STACK_FRAME_PATTERN = /^\s+at /;

export function serializeError(thrown) {
  if (!Error.isError(thrown)) {
    let description = describeThrownValue(thrown);
    return { message: description, header: description, stack: null };
  }

  let message = String(thrown.message);
  let fallbackHeader = Error.prototype.toString.call(thrown);

  if (typeof thrown.stack !== 'string') {
    return { message, header: fallbackHeader, stack: null };
  }

  let { header, frames } = splitStack(thrown.stack);
  return { message, header: header || fallbackHeader, stack: frames };
}

function splitStack(stack) {
  let lines = stack.split('\n');
  let firstFrameIndex = lines.findIndex(line => STACK_FRAME_PATTERN.test(line));

  if (firstFrameIndex === -1) {
    return { header: stack, frames: null };
  }

  let frames = trimStackFrames(lines.slice(firstFrameIndex));

  return {
    header: lines.slice(0, firstFrameIndex).join('\n'),
    frames: frames.length > 0 ? frames.join('\n') : null,
  };
}

function describeThrownValue(value) {
  return typeof value === 'string' ? value : inspect(value);
}
