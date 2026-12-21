import { describeType } from "#utils/describe-type";
import { isPlainObject } from "#utils/is-plain-object";

export class SpecScope {
  static empty() {
    return new SpecScope();
  }

  static named(name, tags={}) {
    return new SpecScope({ names: [name], tags });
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

    if (Object.hasOwn(tags, 'timeout') && typeof tags.timeout !== 'number') {
      throw callSite.attachTo(new TypeError(`Tag "timeout" must be a number, got ${describeType(tags.timeout)}`));
    }

    if (Object.hasOwn(tags, 'skip') && typeof tags.skip !== 'boolean') {
      throw callSite.attachTo(new TypeError(`Tag "skip" must be a boolean, got ${describeType(tags.skip)}`));
    }
  }

  constructor({ names=[], tags={}, setups=[], teardowns=[] }={}) {
    this.names = names;
    this.tags = tags;
    this.setups = setups;
    this.teardowns = teardowns;
  }

  get name() {
    return this.names.reduce(joinName, '');
  }

  extend(other) {
    return new SpecScope({
      names: [...this.names, ...other.names],
      tags: { ...this.tags, ...other.tags },
      setups: [...this.setups, ...other.setups],
      teardowns: [...this.teardowns, ...other.teardowns],
    });
  }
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
