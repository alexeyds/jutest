import { readSourceLine } from "#utils/read-source-line";
import { presentAssertionFailure } from "./assertion-failure.js";
import { shortenPaths } from "./shorten-paths.js";
import { findSourceFrame, parseVisibleFrames } from "./source-frame.js";
import { indentText } from "./text-layout.js";

export async function presentError(error, { output, rootDir, sourceOverrides={} }) {
  let message = output.style('red', presentErrorMessage(error));
  let sourceDetails = await presentSourceDetails(error, { output, rootDir, sourceOverrides });

  return sourceDetails.length > 0 ? [message, '', ...sourceDetails].join('\n') : message;
}

function presentErrorMessage(error) {
  if (error.assertionFailure) {
    return presentAssertionFailure(error);
  }

  return error.message === '' ? `${error.header} (no message)` : error.header;
}

async function presentSourceDetails({ stack }, { output, rootDir, sourceOverrides }) {
  if (stack === null) {
    return [output.style('yellow', '(no stack trace)')];
  }

  let frames = parseVisibleFrames(stack);
  let sourceFrame = findSourceFrame(frames, { rootDir });
  let sourceLines = sourceFrame
    ? [output.style('yellow', await readSourceLine(sourceFrame.location, { sourceOverrides }))]
    : [];

  let frameLines = frames.map(frame => {
    let isHighlighted = frame === sourceFrame && frames.length > 1;
    let text = shortenPaths(presentFrame(frame, { sourceOverrides }), { rootDir });

    return indentText(output.style(isHighlighted ? 'yellow' : 'cyan', text), 2);
  });

  return [...sourceLines, ...frameLines];
}

function presentFrame({ text, location }, { sourceOverrides }) {
  let isMutated = location !== null && Object.hasOwn(sourceOverrides, location.file);
  return isMutated ? `${text} (mutated)` : text;
}
