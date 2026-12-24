import { Markers } from "./markers.js";

let TITLE_PREFIX = '# ';

export function splitCases(text) {
  let cases = [];
  let isInsideSearchBlock = false;

  for (let [index, line] of text.split(/\r?\n/).entries()) {
    let content = line.trim();
    let lineNumber = index + 1;

    if (!isInsideSearchBlock && content.startsWith(TITLE_PREFIX)) {
      cases.push({ title: content.slice(TITLE_PREFIX.length).trim(), lineNumber, lines: [] });
    } else if (cases.length > 0) {
      cases.at(-1).lines.push(line);
    } else if (content !== '') {
      cases.push({ title: null, lineNumber, lines: [line] });
    }

    if (content === Markers.search) {
      isInsideSearchBlock = true;
    } else if (content === Markers.replace) {
      isInsideSearchBlock = false;
    }
  }

  return cases;
}
