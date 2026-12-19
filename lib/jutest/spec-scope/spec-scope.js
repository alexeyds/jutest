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

function joinName(joinedNames, name) {
  if (joinedNames === '' || startsWithMemberSymbol(name)) {
    return joinedNames + name;
  }

  return `${joinedNames} ${name}`;
}

function startsWithMemberSymbol(name) {
  return /^[.#:]/.test(name);
}
