import { describeType } from "#utils/describe-type";
import { isPlainObject } from "#utils/is-plain-object";

let RESERVED_TAG_TYPES = {
  timeout: 'number',
  skip: 'boolean',
};

let RESERVED_ASSERTION_NAMES = ['extend', 'async'];

export class SpecScope {
  static empty() {
    return new SpecScope();
  }

  static named(name, tags={}) {
    return new SpecScope({ names: name ? [name] : [], tags });
  }

  static combine(scopes) {
    return scopes.reduce((combined, scope) => combined.extend(scope), SpecScope.empty());
  }

  static validateTags(tags, callSite) {
    if (!isPlainObject(tags)) {
      throw callSite.attachTo(new TypeError(`Tags must be an object, got ${describeType(tags)}`));
    }

    for (let [name, value] of Object.entries(tags)) {
      if (!isValidTagValue(value)) {
        throw callSite.attachTo(new TypeError(`Tag "${name}" must be a string, number or boolean, got ${describeType(value)}`));
      }
    }

    for (let [name, type] of Object.entries(RESERVED_TAG_TYPES)) {
      if (Object.hasOwn(tags, name) && typeof tags[name] !== type) {
        throw callSite.attachTo(new TypeError(`Tag "${name}" must be a ${type}, got ${describeType(tags[name])}`));
      }
    }
  }

  static validateMatchers(matchers, callSite) {
    if (!Array.isArray(matchers)) {
      throw callSite.attachTo(new TypeError(`Matchers must be an array, got ${describeType(matchers)}`));
    }

    for (let matcher of matchers) {
      if (typeof matcher?.name !== 'string' || matcher.name === '' || typeof matcher.run !== 'function') {
        throw callSite.attachTo(new TypeError(`Matcher must be an object with a name and a run function, got ${describeType(matcher)}`));
      }

      if (!matcher.isAsync && RESERVED_ASSERTION_NAMES.includes(matcher.name)) {
        throw callSite.attachTo(new TypeError(`Matcher can't be named "${matcher.name}", this name is reserved`));
      }
    }
  }

  constructor({ names=[], tags={}, matchers=[], setups=[], teardowns=[], beforeTestAssertions=[], afterTestAssertions=[] }={}) {
    this.names = names;
    this.tags = tags;
    this.matchers = matchers;
    this.setups = setups;
    this.teardowns = teardowns;
    this.beforeTestAssertions = beforeTestAssertions;
    this.afterTestAssertions = afterTestAssertions;
  }

  get name() {
    return this.names.reduce(joinName, '');
  }

  extend(other) {
    return new SpecScope({
      names: [...this.names, ...other.names],
      tags: extendTags(this.tags, other.tags),
      matchers: [...this.matchers, ...other.matchers],
      setups: [...this.setups, ...other.setups],
      teardowns: [...this.teardowns, ...other.teardowns],
      beforeTestAssertions: [...this.beforeTestAssertions, ...other.beforeTestAssertions],
      afterTestAssertions: [...this.afterTestAssertions, ...other.afterTestAssertions],
    });
  }
}

function extendTags(tags, otherTags) {
  let extendedTags = { ...tags, ...otherTags };
  return tags.skip ? { ...extendedTags, skip: true } : extendedTags;
}

function isValidTagValue(value) {
  return ['string', 'number', 'boolean'].includes(typeof value);
}

function joinName(joinedNames, name) {
  if (joinedNames === '' || startsWithMemberSymbol(name)) {
    return joinedNames + name;
  }

  return `${joinedNames} ${name}`;
}

function startsWithMemberSymbol(name) {
  return /^[.#:]/.test(name);
}
