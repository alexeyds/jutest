import { types } from "node:util";
import { TypeComparator } from "./type-comparator.js";

export let arrayComparator = new TypeComparator('Array', {
  isType: Array.isArray,
  compare: pair => (
    pair.actual.length === pair.expected.length
      && pair.compareProperties()
  ),
});

export let dateComparator = new TypeComparator('Date', {
  isType: types.isDate,
  compare: pair => (
    Object.is(pair.actual.getTime(), pair.expected.getTime())
      && pair.compareProperties()
  ),
});

export let regExpComparator = new TypeComparator('RegExp', {
  isType: types.isRegExp,
  compare: pair => (
    pair.actual.source === pair.expected.source
      && pair.actual.flags === pair.expected.flags
      && pair.actual.lastIndex === pair.expected.lastIndex
      && pair.compareProperties()
  ),
});

export let boxedPrimitiveComparator = new TypeComparator('BoxedPrimitive', {
  isType: types.isBoxedPrimitive,
  compare: pair => (
    Object.is(pair.actual.valueOf(), pair.expected.valueOf())
      && pair.compareProperties()
  ),
});

export let errorComparator = new TypeComparator('Error', {
  isType: Error.isError,
  compare: pair => {
    let { actual, expected } = pair;

    return actual.name === expected.name
      && actual.message === expected.message
      && Object.hasOwn(actual, 'cause') === Object.hasOwn(expected, 'cause')
      && pair.childPair(actual.cause, expected.cause).compare()
      && pair.childPair(actual.errors, expected.errors).compare()
      && pair.compareProperties();
  },
});

export let mapComparator = new TypeComparator('Map', {
  isType: types.isMap,
  compare: pair => {
    let { actual, expected } = pair;

    if (actual.size !== expected.size) {
      return false;
    }

    let sharedKeys = [...actual.keys()].filter(key => expected.has(key));
    let unmatchedEntries = [...actual].filter(([key]) => !expected.has(key));
    let candidateEntries = [...expected].filter(([key]) => !actual.has(key));

    return sharedKeys.every(key => pair.childPair(actual.get(key), expected.get(key)).compare())
      && unmatchedEntries.every(([key, value]) => takeMatching(candidateEntries, ([candidateKey, candidateValue]) => (
        pair.childPair(key, candidateKey).compare() && pair.childPair(value, candidateValue).compare()
      )))
      && pair.compareProperties();
  },
});

export let setComparator = new TypeComparator('Set', {
  isType: types.isSet,
  compare: pair => {
    let { actual, expected } = pair;

    if (actual.size !== expected.size) {
      return false;
    }

    let unmatchedValues = [...actual].filter(value => !expected.has(value));
    let candidateValues = [...expected].filter(value => !actual.has(value));

    return unmatchedValues.every(value => takeMatching(candidateValues, candidate => (
      pair.childPair(value, candidate).compare()
    )))
      && pair.compareProperties();
  },
});

export let arrayBufferComparator = new TypeComparator('ArrayBuffer', {
  isType: types.isAnyArrayBuffer,
  compare: pair => compareBytes(new Uint8Array(pair.actual), new Uint8Array(pair.expected)),
});

export let dataViewComparator = new TypeComparator('DataView', {
  isType: types.isDataView,
  compare: pair => compareBytes(bytesOf(pair.actual), bytesOf(pair.expected)),
});

export let identityOnlyComparator = new TypeComparator('IdentityOnly', {
  isType: isComparableOnlyByIdentity,
  compare: () => false,
});

export let objectComparator = new TypeComparator('Object', {
  isType: () => true,
  compare: pair => pair.compareProperties(),
});

export let TYPE_COMPARATORS = [
  arrayComparator,
  dateComparator,
  regExpComparator,
  boxedPrimitiveComparator,
  errorComparator,
  mapComparator,
  setComparator,
  arrayBufferComparator,
  dataViewComparator,
  identityOnlyComparator,
  objectComparator,
];

function compareBytes(actualBytes, expectedBytes) {
  return actualBytes.length === expectedBytes.length
    && actualBytes.every((byte, index) => byte === expectedBytes[index]);
}

function bytesOf(dataView) {
  return new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
}

function takeMatching(candidates, isMatching) {
  let index = candidates.findIndex(isMatching);

  if (index === -1) {
    return false;
  }

  candidates.splice(index, 1);
  return true;
}

function isComparableOnlyByIdentity(value) {
  return types.isWeakMap(value)
    || types.isWeakSet(value)
    || types.isPromise(value)
    || value instanceof WeakRef;
}
