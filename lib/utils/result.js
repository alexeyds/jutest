import { describeType } from "#utils/describe-type";

export class Result {
  static init({ value=null, errors=[] }={}) {
    return new Result({ value, errors });
  }

  static success(value) {
    return Result.init({ value });
  }

  static failure(errors) {
    return Result.init({ errors });
  }

  static all(results) {
    return Result.init({
      value: results.map(({ value }) => value),
      errors: results.flatMap(({ errors }) => errors),
    });
  }

  static async run(fn) {
    let ownHalt = null;

    let unwrap = (result, onFailure) => {
      assertIsResult(result);

      if (!result.success) {
        if (typeof onFailure === 'function') {
          onFailure(result.errors);
        }

        ownHalt = new Halt(result);
        throw ownHalt;
      }

      return result.value;
    };

    try {
      return Result.success(await fn(unwrap));
    } catch(error) {
      if (error === ownHalt) {
        return error.result;
      }

      throw error;
    }
  }

  constructor({ value, errors }) {
    this.success = errors.length === 0;
    this.errors = errors;
    this.value = this.success ? value : null;
  }

  mapErrors(fn) {
    return Result.init({ value: this.value, errors: this.errors.map(error => fn(error)) });
  }
}

class Halt extends Error {
  constructor(result) {
    super("Failed result was unwrapped outside of its Result.run");
    this.result = result;
  }
}

function assertIsResult(result) {
  if (!(result instanceof Result)) {
    throw new TypeError(`Only results can be unwrapped, got ${describeType(result)}`);
  }
}
