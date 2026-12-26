import { jutest } from "jutest-stable";
import { createMixin } from "#utils/create-mixin";

class Counter {
  #count = 0;

  increment(by=1) {
    this.#count += by;
    return this.#count;
  }

  get count() {
    return this.#count;
  }

  set count(value) {
    this.#count = value;
  }

  get isEmpty() {
    return this.#count === 0;
  }
}

function mixedIntoNewClass(mixin) {
  class Host {}
  mixin.mixInto(Host);
  return Host;
}

jutest.describe("createMixin", s => {
  s.describe("#mixInto", s => {
    s.test("forwards exposed methods to mixin instance", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: ['increment'] }));
      let host = new Host();

      host.increment();

      t.equal(host.increment(2), 3);
    });

    s.test("forwards exposed getters and setters", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: ['count', 'isEmpty'] }));
      let host = new Host();

      host.count = 5;

      t.equal(host.count, 5);
      t.equal(host.isEmpty, false);
    });

    s.test("does not forward setters missing from mixin class", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: ['isEmpty'] }));

      t.equal(Object.getOwnPropertyDescriptor(Host.prototype, 'isEmpty').set, undefined);
    });

    s.test("does not expose members that are not listed", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: ['increment'] }));

      t.equal('count' in Host.prototype, false);
    });

    s.test("exposes no members by default", t => {
      let Host = mixedIntoNewClass(createMixin(Counter));

      t.same(Reflect.ownKeys(Host.prototype).filter(name => typeof name === 'string'), ['constructor']);
    });

    s.test("exposes all public members when told to", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: 'all' }));
      let host = new Host();

      host.increment(3);

      t.equal(host.count, 3);
      t.equal(host.isEmpty, false);
      t.notEqual(Host.prototype.constructor, Counter);
    });

    s.test("keeps members defined by target class", t => {
      let mixin = createMixin(Counter, { expose: ['increment'] });

      class Host {
        increment() {
          return 'own increment';
        }
      }

      mixin.mixInto(Host);

      t.equal(new Host().increment(), 'own increment');
    });

    s.test("keeps forwarders non-enumerable", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: 'all' }));

      t.same(Object.keys(Host.prototype), []);
    });

    s.test("forwards to separate instances for each host", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: 'all' }));
      let firstHost = new Host();
      let secondHost = new Host();

      firstHost.increment(5);

      t.equal(firstHost.count, 5);
      t.equal(secondHost.count, 0);
    });

    s.test("makes forwarders available to subclasses", t => {
      let Host = mixedIntoNewClass(createMixin(Counter, { expose: 'all' }));
      class ChildHost extends Host {}

      t.equal(new ChildHost().increment(), 1);
    });
  });

  s.describe("#of", s => {
    s.test("returns mixin instance used by forwarders", t => {
      let mixin = createMixin(Counter, { expose: ['increment'] });
      let host = new (mixedIntoNewClass(mixin))();

      host.increment(4);

      t.equal(mixin.of(host).count, 4);
    });

    s.test("creates instance lazily without arguments", t => {
      let mixin = createMixin(Counter);
      let host = new (mixedIntoNewClass(mixin))();

      t.assert(mixin.of(host) instanceof Counter);
      t.equal(mixin.of(host), mixin.of(host));
      t.equal(mixin.of(host).count, 0);
    });

    s.test("keeps mixin instance non-enumerable", t => {
      let mixin = createMixin(Counter);
      let host = new (mixedIntoNewClass(mixin))();

      mixin.of(host);
      let enumerableKeys = Reflect.ownKeys(host).filter(key => Object.prototype.propertyIsEnumerable.call(host, key));

      t.equal(Reflect.ownKeys(host).length, 1);
      t.same(enumerableKeys, []);
    });

    s.test("uses separate instances for mixins of the same class", t => {
      let firstMixin = createMixin(Counter);
      let secondMixin = createMixin(Counter);

      class Host {}

      firstMixin.mixInto(Host);
      secondMixin.mixInto(Host);

      let host = new Host();

      t.notEqual(firstMixin.of(host), secondMixin.of(host));
    });
  });

  s.describe("#isMixedInto", s => {
    s.test("returns true for instances of target class and its subclasses", t => {
      let mixin = createMixin(Counter);
      let Host = mixedIntoNewClass(mixin);
      class ChildHost extends Host {}

      t.equal(mixin.isMixedInto(new Host()), true);
      t.equal(mixin.isMixedInto(new ChildHost()), true);
    });

    s.test("returns false for other values", t => {
      let mixin = createMixin(Counter);
      let otherMixin = createMixin(Counter);
      let otherHost = new (mixedIntoNewClass(otherMixin))();

      t.equal(mixin.isMixedInto(otherHost), false);
      t.equal(mixin.isMixedInto(new Counter()), false);
      t.equal(mixin.isMixedInto(null), false);
      t.equal(mixin.isMixedInto('string'), false);
    });
  });
});
