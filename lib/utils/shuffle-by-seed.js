import { hash } from "node:crypto";

export function shuffleBySeed(items, { seed, getKey }) {
  return items
    .map(item => ({ item, rank: hash('sha1', `${seed}:${getKey(item)}`) }))
    .sort((a, b) => compareRanks(a.rank, b.rank))
    .map(({ item }) => item);
}

function compareRanks(rank, otherRank) {
  if (rank === otherRank) {
    return 0;
  }

  return rank < otherRank ? -1 : 1;
}
