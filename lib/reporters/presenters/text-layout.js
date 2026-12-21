export function indentText(text, width) {
  let indent = ' '.repeat(width);
  return text.split('\n').map(line => line === '' ? line : indent + line).join('\n');
}

export function prefixText(prefix, text) {
  let [firstLine, ...otherLines] = text.split('\n');
  let otherText = otherLines.map(line => '\n' + indentText(line, prefix.length)).join('');

  return prefix + firstLine + otherText;
}
