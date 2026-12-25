import { describeType } from "#utils/describe-type";
import { isPlainObject } from "#utils/is-plain-object";

let RESERVED_TAG_TYPES = {
  timeout: 'number',
  skip: 'boolean',
};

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

  constructor({ names=[], tags={}, setups=[], teardowns=[], beforeTestAssertions=[], afterTestAssertions=[] }={}) {
    this.names = names;
    this.tags = tags;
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
