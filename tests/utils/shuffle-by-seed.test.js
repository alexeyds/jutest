import { jutest } from "jutest-stable";
import { shuffleBySeed } from "#utils/shuffle-by-seed";

let names = ["a", "b", "c", "d", "e", "f", "g", "h"];

function shuffle(items, { seed=1, getKey=item => item }={}) {
  return shuffleBySeed(items, { seed, getKey });
}

jutest("shuffleBySeed", s => {
  s.test("changes order of items without losing any", t => {
    let shuffled = shuffle(names);

    t.notSame(shuffled, names);
    t.same(shuffled.toSorted(), names);
  });

  s.test("returns different order for different seeds", t => {
    let shuffled = shuffle(names, { seed: 2 });

    t.notSame(shuffled, shuffle(names, { seed: 1 }));
    t.same(shuffled.toSorted(), names);
  });

  s.test("returns the same order for the same seed, regardless of the initial order", t => {
    t.same(shuffle(names.toReversed()), shuffle(names));
  });

  s.test("keeps relative order when some of the items are removed", t => {
    let remaining = shuffle(names).filter(name => name !== "c" && name !== "f");
    t.same(shuffle(["a", "b", "d", "e", "g", "h"]), remaining);
  });

  s.test("orders items by their keys", t => {
    let users = names.map(name => ({ name }));
    let shuffled = shuffle(users, { getKey: user => user.name });

    t.same(shuffled.map(user => user.name), shuffle(names));
  });

  s.test("keeps order of items with the same key", t => {
    t.same(shuffle(names, { getKey: () => "same" }), names);
  });

  s.test("doesn't change the original array", t => {
    let items = ["d", "c", "b", "a"];
    shuffle(items);

    t.same(items, ["d", "c", "b", "a"]);
  });
});
