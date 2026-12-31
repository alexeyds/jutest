export function filterExamples(examples, filters) {
  let words = filters.flatMap(filter => filter.toLowerCase().split(' '));

  return examples.filter(({ pathInLocation }) => {
    let text = pathInLocation.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
