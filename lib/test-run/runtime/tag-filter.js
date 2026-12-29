export class TagFilter {
  #includeTags;
  #excludeTags;

  constructor({ includeTags={}, excludeTags={} }={}) {
    this.#includeTags = includeTags;
    this.#excludeTags = excludeTags;
  }

  get isEmpty() {
    return !hasTags(this.#includeTags) && !hasTags(this.#excludeTags);
  }

  matches(tags) {
    let isIncluded = !hasTags(this.#includeTags) || doSomeTagsMatch(this.#includeTags, tags);
    return isIncluded && !doSomeTagsMatch(this.#excludeTags, tags);
  }
}

function hasTags(tags) {
  return Object.keys(tags).length > 0;
}

function doSomeTagsMatch(expectedTags, tags) {
  return Object.entries(expectedTags).some(([name, expectedValues]) => (
    Object.hasOwn(tags, name) && [expectedValues].flat().some(value => String(value) === String(tags[name]))
  ));
}
