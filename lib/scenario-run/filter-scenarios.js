export function filterScenarios(scenarios, filters) {
  let words = filters.flatMap(filter => filter.toLowerCase().split(' '));

  return scenarios.filter(({ pathInLocation }) => {
    let text = pathInLocation.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
