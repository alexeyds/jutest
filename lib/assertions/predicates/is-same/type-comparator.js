export class TypeComparator {
  #isType;
  #compare;

  constructor(name, { isType, compare }) {
    this.name = name;
    this.#isType = isType;
    this.#compare = compare;
  }

  appliesTo(pair) {
    return this.#isType(pair.actual) || this.#isType(pair.expected);
  }

  compare(pair) {
    return this.#isType(pair.actual)
      && this.#isType(pair.expected)
      && !!this.#compare(pair);
  }
}
