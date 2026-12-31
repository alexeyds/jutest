export function selectCases(parsedCases, { lines }) {
  let nearestCases = lines.map(line => parsedCases.findLast(({ lineNumber }) => lineNumber <= line));
  let isWholeFileSelected = lines.length === 0 || nearestCases.includes(undefined);

  return isWholeFileSelected ? parsedCases : parsedCases.filter(parsedCase => nearestCases.includes(parsedCase));
}
