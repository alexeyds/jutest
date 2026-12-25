export function doesErrorMatch(error, expected) {
  if (expected === undefined) {
    return true;
  } else if (typeof expected === 'string') {
    return hasMessage(error) && errorMessage(error).includes(expected);
  } else if (expected instanceof RegExp) {
    return hasMessage(error) && new RegExp(expected).test(errorMessage(error));
  } else if (typeof expected === 'function') {
    return doesErrorMatchFunction(error, expected);
  } else {
    return Object.is(error, expected);
  }
}

function doesErrorMatchFunction(error, func) {
  if (func.prototype !== undefined && error instanceof func) {
    return true;
  } else if (isErrorClass(func)) {
    return false;
  } else {
    return !!func(error);
  }
}

function isErrorClass(func) {
  return func === Error || Object.prototype.isPrototypeOf.call(Error, func);
}

function hasMessage(error) {
  return typeof error === 'string' || Error.isError(error);
}

function errorMessage(error) {
  return typeof error === 'string' ? error : error.message;
}
