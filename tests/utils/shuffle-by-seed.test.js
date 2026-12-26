import { jutest } from "jutest-stable";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

let names = ["alpha", "bravo", "delta", "gamma", "omega"];

function shuffleNames(items, seed) {
  return shuffleBySeed(items, { seed, getKey: name => name });
}

jutest.describe("shuffleBySeed", s => {
  s.test("returns the same order for the same seed", t => {
    t.same(shuffleNames(names, 1), shuffleNames(names, 1));
    t.same(shuffleNames(names, 1), shuffleNames(names.toReversed(), 1));
  });

  s.test("produces every possible order of same-length names", t => {
    let orders = new Set();

    for (let seed = 0; seed < 2000; seed++) {
      orders.add(shuffleNames(names, seed).join());
    }

    t.equal(orders.size, 120);
  });

  s.test("keeps relative order when some items are removed", t => {
    for (let seed = 0; seed < 20; seed++) {
      let remainingNames = names.filter(name => name !== "delta");
      t.same(shuffleNames(remainingNames, seed), shuffleNames(names, seed).filter(name => name !== "delta"));
    }
  });

  s.test("keeps order of items with the same key", t => {
    let items = [{ id: 1 }, { id: 2 }, { id: 3 }];
    t.same(shuffleBySeed(items, { seed: 1, getKey: () => "same" }), items);
  });

  s.test("does not change the given array", t => {
    let items = [...names];
    shuffleNames(items, 1);

    t.same(items, names);
  });
});
