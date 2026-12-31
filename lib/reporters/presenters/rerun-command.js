import { shortenPaths } from "./shorten-paths.js";

export function presentRerunCommand({ file, lines, comment }, { output, rootDir, runCommand }) {
  let sortedLines = [...new Set(lines)].sort((a, b) => a - b);
  let location = [shortenPaths(file, { rootDir }), sortedLines.join(',')].filter(part => part !== '').join(':');

  return `${output.style('red', `${runCommand} ${location}`)} ${output.style('cyan', `# ${comment}`)}`;
}
