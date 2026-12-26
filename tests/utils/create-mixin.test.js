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
}

function buildHostClass(mixin, HostClass=class {}) {
  mixin.mixInto(HostClass);
  return HostClass;
}

function buildHost(mixin, HostClass) {
  return new (buildHostClass(mixin, HostClass))();
}

jutest("createMixin", s => {
  s.describe("#of", s => {
    s.test("returns instance of the mixin class", t => {
      let mixin = createMixin(Counter);
      t.equal(mixin.of(buildHost(mixin)) instanceof Counter, true);
    });

    s.test("returns the same instance for the same host", t => {
      let mixin = createMixin(Counter);
      let host = buildHost(mixin);

      t.equal(mixin.of(host), mixin.of(host));
    });

    s.test("returns separate instances for different hosts", t => {
      let mixin = createMixin(Counter);
      let HostClass = buildHostClass(mixin);
      let [host, otherHost] = [new HostClass(), new HostClass()];

      mixin.of(host).increment();

      t.equal(mixin.of(host).count, 1);
      t.equal(mixin.of(otherHost).count, 0);
    });

    s.test("returns undefined for objects without the mixin", t => {
      t.equal(createMixin(Counter).of({}), undefined);
    });
  });

  s.describe("#mixInto", s => {
    s.test("doesn't expose any members by default", t => {
      let host = buildHost(createMixin(Counter));

      t.equal('increment' in host, false);
      t.equal('count' in host, false);
    });

    s.test("forwards exposed methods to the mixin's instance", t => {
      let mixin = createMixin(Counter, { expose: ['increment'] });
      let host = buildHost(mixin);

      t.equal(host.increment(5), 5);
      t.equal(mixin.of(host).count, 5);
      t.equal('count' in host, false);
    });

    s.test("forwards exposed getters and setters", t => {
      let mixin = createMixin(Counter, { expose: ['count'] });
      let host = buildHost(mixin);

      host.count = 3;

      t.equal(host.count, 3);
      t.equal(mixin.of(host).count, 3);
    });

    s.test("exposes inherited members of the mixin class", t => {
      class NamedCounter extends Counter {}
      let host = buildHost(createMixin(NamedCounter, { expose: ['count'] }));

      t.equal(host.count, 0);
    });

    s.test("exposes all members with expose: 'all'", t => {
      let HostClass = class {};
      let mixin = createMixin(Counter, { expose: 'all' });
      let host = buildHost(mixin, HostClass);

      mixin.of(host).increment();

      t.equal(host.count, 1);
      t.equal(host.increment(), 2);
      t.equal(host.constructor, HostClass);
    });

    s.test("keeps host's own methods", t => {
      let host = buildHost(createMixin(Counter, { expose: ['increment'] }), class {
        increment() { return 'host'; }
      });

      t.equal(host.increment(), 'host');
    });

    s.test("doesn't add enumerable properties to the host", t => {
      let mixin = createMixin(Counter, { expose: 'all' });
      let host = buildHost(mixin);
      host.increment();

      let enumerableNames = [];
      for (let name in host) enumerableNames.push(name);

      t.same(enumerableNames, []);
      t.same({ ...host }, {});
    });

    s.test("supports multiple mixins in the same class", t => {
      let mixin = createMixin(Counter);
      let otherMixin = createMixin(Counter);
      let HostClass = buildHostClass(otherMixin, buildHostClass(mixin));
      let host = new HostClass();

      mixin.of(host).increment();

      t.equal(mixin.of(host).count, 1);
      t.equal(otherMixin.of(host).count, 0);
    });
  });

  s.describe("#isMixedInto", s => {
    s.test("is true for instances of classes with the mixin", t => {
      let mixin = createMixin(Counter);
      t.equal(mixin.isMixedInto(buildHost(mixin)), true);
    });

    s.test("is false for objects without the mixin", t => {
      let mixin = createMixin(Counter);

      t.equal(mixin.isMixedInto({}), false);
      t.equal(mixin.isMixedInto(buildHost(createMixin(Counter))), false);
    });

    s.test("is false for values that aren't objects", t => {
      let mixin = createMixin(Counter);

      t.equal(mixin.isMixedInto(null), false);
      t.equal(mixin.isMixedInto('host'), false);
    });
  });
});
