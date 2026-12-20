import { isPlainObject } from "./is-plain-object.js";

export function deepMerge(target, source) {
  let result = { ...target };

  for (let [key, sourceValue] of Object.entries(source)) {
    let targetValue = target[key];
    let areBothMergeable = isPlainObject(targetValue) && isPlainObject(sourceValue);

    result[key] = areBothMergeable ? deepMerge(targetValue, sourceValue) : sourceValue;
  }

  return result;
}
