import { jutest } from "jutest-stable";
import { AssertionArgumentError } from "#assertions/failures/index";

jutest.describe("AssertionArgumentError", s => {
  s.describe("constructor", s => {
    s.test("creates named type error", t => {
      let error = new AssertionArgumentError('invalid');

      t.assert(error instanceof TypeError);
      t.equal(error.name, 'AssertionArgumentError');
      t.equal(error.message, 'invalid');
    });
  });

  s.describe("::isAssertionArgumentError", s => {
    s.test("recognizes assertion argument errors", t => {
      t.equal(AssertionArgumentError.isAssertionArgumentError(new AssertionArgumentError()), true);
    });

    s.test("does not recognize other values", t => {
      t.equal(AssertionArgumentError.isAssertionArgumentError(new TypeError()), false);
      t.equal(AssertionArgumentError.isAssertionArgumentError('error'), false);
      t.equal(AssertionArgumentError.isAssertionArgumentError(null), false);
      t.equal(AssertionArgumentError.isAssertionArgumentError(undefined), false);
    });
  });
});
