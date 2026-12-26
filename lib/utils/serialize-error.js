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

  let { header, frames } = splitStack(thrown.stack, message);
  return { message, header: header || fallbackHeader, stack: frames };
}

function splitStack(stack, message) {
  let lines = stack.split('\n');
  let messageLastLineIndex = findMessageLastLine(stack, message);
  let firstFrameIndex = lines.findIndex((line, index) => index > messageLastLineIndex && isStackFrame(line));

  if (firstFrameIndex === -1) {
    return { header: stack, frames: null };
  }

  let frames = trimStackFrames(lines.slice(firstFrameIndex));

  return {
    header: lines.slice(0, firstFrameIndex).join('\n'),
    frames: frames.length > 0 ? frames.join('\n') : null,
  };
}

function findMessageLastLine(stack, message) {
  let messageStart = message === '' ? -1 : stack.indexOf(message);
  let linesBeforeMessage = stack.slice(0, Math.max(messageStart, 0)).split('\n');

  if (messageStart === -1 || linesBeforeMessage.some(isStackFrame)) {
    return -1;
  }

  return stack.slice(0, messageStart + message.length).split('\n').length - 1;
}

function isStackFrame(line) {
  return STACK_FRAME_PATTERN.test(line);
}

function describeThrownValue(value) {
  return typeof value === 'string' ? value : inspect(value);
}
