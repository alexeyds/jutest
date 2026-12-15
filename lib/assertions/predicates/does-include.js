import { types } from "node:util";
import { isSame } from "./is-same/index.js";
import { describeType } from "./describe-type.js";
import { AssertionArgumentError } from "#assertions/failures/index";

export function doesInclude(actual, expected) {
  if (typeof actual === 'string') {
    return doesStringInclude(actual, expected);
  } else if (types.isMap(actual)) {
    return doesMapInclude(actual, expected);
  } else if (isIterable(actual)) {
    return [...actual].some(item => isSame(item, expected));
  } else if (isPlainObject(actual)) {
    return doesObjectInclude(actual, expected);
  } else {
    throw new AssertionArgumentError(`Expected a string, iterable or plain object to search in, got ${describeType(actual)}`);
  }
}

function doesStringInclude(actual, expected) {
  if (typeof expected !== 'string') {
    throw new AssertionArgumentError(`Expected a string to search for in a string, got ${describeType(expected)}`);
  }

  return actual.includes(expected);
}

function doesMapInclude(actual, expected) {
  if (!Array.isArray(expected) || expected.length !== 2) {
    throw new AssertionArgumentError(`Expected a [key, value] entry to search for in a Map, got ${describeType(expected)}`);
  }

  return [...actual].some(entry => isSame(entry, expected));
}

function doesObjectInclude(actual, expected) {
  if (!isPlainObject(expected)) {
    throw new AssertionArgumentError(`Expected a plain object to search for in a plain object, got ${describeType(expected)}`);
  }

  return ownEnumerableKeys(expected).every(key => (
    Object.prototype.propertyIsEnumerable.call(actual, key) && isSame(actual[key], expected[key])
  ));
}

function ownEnumerableKeys(object) {
  return Reflect.ownKeys(object).filter(key => Object.prototype.propertyIsEnumerable.call(object, key));
}

function isIterable(value) {
  return typeof value?.[Symbol.iterator] === 'function';
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  let prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
