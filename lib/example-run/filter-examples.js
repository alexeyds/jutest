export function filterExamples(examples, { words, getText }) {
  return examples.filter(example => {
    let text = getText(example).toLowerCase();
    return words.every(word => text.includes(word.toLowerCase()));
  });
}
