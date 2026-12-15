import { types } from "node:util";

let TYPE_COMPARATORS = [
  { matches: Array.isArray, compare: compareArrays },
  { matches: types.isDate, compare: compareDates },
  { matches: types.isRegExp, compare: compareRegExps },
  { matches: types.isBoxedPrimitive, compare: compareBoxedPrimitives },
  { matches: Error.isError, compare: compareErrors },
  { matches: types.isMap, compare: compareMaps },
  { matches: types.isSet, compare: compareSets },
  { matches: types.isAnyArrayBuffer, compare: compareArrayBuffers },
  { matches: types.isDataView, compare: compareDataViews },
  { matches: isComparableOnlyByIdentity, compare: () => false },
];

export function isSame(actual, expected) {
  return compareValues(actual, expected, new PairsInProgress());
}

function compareValues(actual, expected, pairsInProgress) {
  if (Object.is(actual, expected)) {
    return true;
  }

  if (!isObject(actual) || !isObject(expected)) {
    return false;
  }

  if (Object.getPrototypeOf(actual) !== Object.getPrototypeOf(expected)) {
    return false;
  }

  if (pairsInProgress.has(actual, expected)) {
    return true;
  }

  pairsInProgress.add(actual, expected);
  let result = compareObjects(actual, expected, pairsInProgress);
  pairsInProgress.delete(actual, expected);

  return result;
}

function compareObjects(actual, expected, pairsInProgress) {
  let comparator = TYPE_COMPARATORS.find(({ matches }) => matches(actual) || matches(expected));

  if (!comparator) {
    return compareProperties(actual, expected, pairsInProgress);
  }

  return comparator.matches(actual)
    && comparator.matches(expected)
    && comparator.compare(actual, expected, pairsInProgress);
}

function compareProperties(actual, expected, pairsInProgress) {
  let actualKeys = ownEnumerableKeys(actual);
  let expectedKeys = ownEnumerableKeys(expected);

  return actualKeys.length === expectedKeys.length
    && actualKeys.every(key => (
      isOwnEnumerable(expected, key) && compareValues(actual[key], expected[key], pairsInProgress)
    ));
}

function compareArrays(actual, expected, pairsInProgress) {
  return actual.length === expected.length
    && compareProperties(actual, expected, pairsInProgress);
}

function compareDates(actual, expected, pairsInProgress) {
  return Object.is(actual.getTime(), expected.getTime())
    && compareProperties(actual, expected, pairsInProgress);
}

function compareRegExps(actual, expected, pairsInProgress) {
  return actual.source === expected.source
    && actual.flags === expected.flags
    && actual.lastIndex === expected.lastIndex
    && compareProperties(actual, expected, pairsInProgress);
}

function compareBoxedPrimitives(actual, expected, pairsInProgress) {
  return Object.is(actual.valueOf(), expected.valueOf())
    && compareProperties(actual, expected, pairsInProgress);
}

function compareErrors(actual, expected, pairsInProgress) {
  return actual.name === expected.name
    && actual.message === expected.message
    && Object.hasOwn(actual, 'cause') === Object.hasOwn(expected, 'cause')
    && compareValues(actual.cause, expected.cause, pairsInProgress)
    && compareValues(actual.errors, expected.errors, pairsInProgress)
    && compareProperties(actual, expected, pairsInProgress);
}

function compareMaps(actual, expected, pairsInProgress) {
  if (actual.size !== expected.size) {
    return false;
  }

  let sharedKeys = [...actual.keys()].filter(key => expected.has(key));
  let unmatchedEntries = [...actual].filter(([key]) => !expected.has(key));
  let candidateEntries = [...expected].filter(([key]) => !actual.has(key));

  return sharedKeys.every(key => compareValues(actual.get(key), expected.get(key), pairsInProgress))
    && unmatchedEntries.every(([key, value]) => takeMatching(candidateEntries, ([candidateKey, candidateValue]) => (
      compareValues(key, candidateKey, pairsInProgress) && compareValues(value, candidateValue, pairsInProgress)
    )))
    && compareProperties(actual, expected, pairsInProgress);
}

function compareSets(actual, expected, pairsInProgress) {
  if (actual.size !== expected.size) {
    return false;
  }

  let unmatchedValues = [...actual].filter(value => !expected.has(value));
  let candidateValues = [...expected].filter(value => !actual.has(value));

  return unmatchedValues.every(value => takeMatching(candidateValues, candidate => (
    compareValues(value, candidate, pairsInProgress)
  )))
    && compareProperties(actual, expected, pairsInProgress);
}

function compareArrayBuffers(actual, expected) {
  return compareBytes(new Uint8Array(actual), new Uint8Array(expected));
}

function compareDataViews(actual, expected) {
  return compareBytes(
    new Uint8Array(actual.buffer, actual.byteOffset, actual.byteLength),
    new Uint8Array(expected.buffer, expected.byteOffset, expected.byteLength),
  );
}

function compareBytes(actualBytes, expectedBytes) {
  return actualBytes.length === expectedBytes.length
    && actualBytes.every((byte, index) => byte === expectedBytes[index]);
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

function ownEnumerableKeys(object) {
  return Reflect.ownKeys(object).filter(key => isOwnEnumerable(object, key));
}

function isOwnEnumerable(object, key) {
  return Object.prototype.propertyIsEnumerable.call(object, key);
}

function isObject(value) {
  return value !== null && typeof value === 'object';
}

class PairsInProgress {
  #expectedByActual = new Map();

  has(actual, expected) {
    return this.#expectedByActual.get(actual)?.has(expected) ?? false;
  }

  add(actual, expected) {
    if (!this.#expectedByActual.has(actual)) {
      this.#expectedByActual.set(actual, new Set());
    }

    this.#expectedByActual.get(actual).add(expected);
  }

  delete(actual, expected) {
    this.#expectedByActual.get(actual).delete(expected);
  }
}
