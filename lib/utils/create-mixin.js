let EXPOSE_ALL = 'all';

export function createMixin(mixinClass, { expose=[] }={}) {
  let slot = Symbol(`${mixinClass.name}Mixin`);

  return {
    mixInto(targetClass) {
      defineLazySlot(targetClass.prototype, slot, mixinClass);
      defineForwarders(targetClass.prototype, mixinClass.prototype, slot, exposedNames(mixinClass, expose));
    },

    of(host) {
      return host[slot];
    },

    isMixedInto(value) {
      return typeof value === 'object' && value !== null && slot in value;
    },
  };
}

function exposedNames(mixinClass, expose) {
  return expose === EXPOSE_ALL ? publicMemberNames(mixinClass.prototype) : expose;
}

function publicMemberNames(prototype) {
  return Reflect.ownKeys(prototype).filter(name => name !== 'constructor');
}

function defineLazySlot(targetPrototype, slot, mixinClass) {
  Object.defineProperty(targetPrototype, slot, {
    get() {
      return defineSlotValue(this, slot, new mixinClass());
    },
    configurable: true,
    enumerable: false,
  });
}

function defineSlotValue(host, slot, instance) {
  Object.defineProperty(host, slot, {
    value: instance,
    writable: true,
    configurable: true,
    enumerable: false,
  });

  return instance;
}

function defineForwarders(targetPrototype, mixinPrototype, slot, names) {
  let namesToForward = names.filter(name => !Object.hasOwn(targetPrototype, name));

  for (let name of namesToForward) {
    Object.defineProperty(targetPrototype, name, {
      ...forwardingDescriptor(findDescriptor(mixinPrototype, name), slot, name),
      configurable: true,
      enumerable: false,
    });
  }
}

function forwardingDescriptor(mixinDescriptor, slot, name) {
  if (mixinDescriptor?.get || mixinDescriptor?.set) {
    return {
      get: mixinDescriptor.get && function() { return this[slot][name]; },
      set: mixinDescriptor.set && function(value) { this[slot][name] = value; },
    };
  } else {
    return {
      value: function(...args) { return this[slot][name](...args); },
      writable: true,
    };
  }
}

function findDescriptor(prototype, name) {
  for (let current = prototype; current; current = Object.getPrototypeOf(current)) {
    let descriptor = Object.getOwnPropertyDescriptor(current, name);
    if (descriptor) return descriptor;
  }
}
