import { jutest } from "jutest-stable";
import { Result } from "#utils/result";

jutest("Result", s => {
  s.describe("#init", s => {
    s.test("is successful without errors", t => {
      t.same({ ...Result.init({ value: 1 }) }, { success: true, errors: [], value: 1 });
    });

    s.test("is failed and has no value with errors", t => {
      t.same({ ...Result.init({ value: 1, errors: ["invalid"] }) }, { success: false, errors: ["invalid"], value: null });
    });

    s.test("doesn't require a value", t => {
      t.same({ ...Result.init() }, { success: true, errors: [], value: null });
    });
  });

  s.describe("#success", s => {
    s.test("builds successful result with the value", t => {
      t.same(Result.success(1), Result.init({ value: 1 }));
    });
  });

  s.describe("#failure", s => {
    s.test("builds failed result with the errors", t => {
      t.same(Result.failure(["invalid"]), Result.init({ errors: ["invalid"] }));
    });
  });

  s.describe("#all", s => {
    s.test("combines values of successful results", t => {
      t.same(Result.all([Result.success(1), Result.success(2)]), Result.success([1, 2]));
    });

    s.test("fails with errors of all failed results", t => {
      let result = Result.all([Result.failure(["one", "two"]), Result.success(1), Result.failure(["three"])]);
      t.same(result, Result.failure(["one", "two", "three"]));
    });

    s.test("is successful without results", t => {
      t.same(Result.all([]), Result.success([]));
    });
  });

  s.describe("#mapErrors", s => {
    s.test("replaces each error with the returned one", t => {
      let result = Result.failure(["invalid", "missing"]).mapErrors(message => ({ message }));
      t.same(result, Result.failure([{ message: "invalid" }, { message: "missing" }]));
    });

    s.test("keeps the value of a successful result", t => {
      t.same(Result.success(1).mapErrors(message => ({ message })), Result.success(1));
    });
  });

  s.describe("#run", s => {
    s.test("returns successful result with the returned value", async t => {
      let result = await Result.run(() => 1);
      t.same({ ...result }, { success: true, errors: [], value: 1 });
    });

    s.test("unwraps values of successful results", async t => {
      let { value } = await Result.run(async unwrap => {
        let price = unwrap(await Promise.resolve(Result.success(100)));
        let tax = unwrap(Result.success(price / 10));

        return { price, tax };
      });

      t.same(value, { price: 100, tax: 10 });
    });

    s.test("stops at the first failed result and returns its errors", async t => {
      let startedSteps = [];

      let result = await Result.run(unwrap => {
        startedSteps.push("first");
        unwrap(Result.failure(["invalid price", "invalid tax"]));
        startedSteps.push("second");
        unwrap(Result.failure(["invalid discount"]));
      });

      t.same({ ...result }, { success: false, errors: ["invalid price", "invalid tax"], value: null });
      t.same(startedSteps, ["first"]);
    });

    s.test("passes errors of the failed result to the function given to unwrap", async t => {
      let reportedErrors = [];
      let reportErrors = errors => reportedErrors.push(...errors);

      let result = await Result.run(unwrap => {
        unwrap(Result.success(1), reportErrors);
        unwrap(Result.failure(["invalid price", "invalid tax"]), reportErrors);
        unwrap(Result.failure(["invalid discount"]), reportErrors);
      });

      t.same(result, Result.failure(["invalid price", "invalid tax"]));
      t.same(reportedErrors, ["invalid price", "invalid tax"]);
    });

    s.test("stops when a result is unwrapped inside a callback", async t => {
      let { errors } = await Result.run(unwrap => [Result.success(1), Result.failure(["invalid"])].map(unwrap));
      t.same(errors, ["invalid"]);
    });

    s.test("stops the run that unwrap belongs to when runs are nested", async t => {
      let isOuterRunContinued = false;

      let { errors } = await Result.run(async unwrap => {
        await Result.run(() => unwrap(Result.failure(["invalid"])));
        isOuterRunContinued = true;
      });

      t.same(errors, ["invalid"]);
      t.equal(isOuterRunContinued, false);
    });

    s.test("doesn't turn thrown errors into results", async t => {
      await t.async.rejects(Result.run(() => {
        throw new Error("run crashed");
      }), "run crashed");
    });

    s.test("rejects when unwrapped value is not a result", async t => {
      await t.async.rejects(
        Result.run(unwrap => unwrap(Promise.resolve(Result.success(1)))),
        "Only results can be unwrapped, got Promise"
      );

      await t.async.rejects(
        Result.run(unwrap => unwrap({ success: true })),
        "Only results can be unwrapped, got Object"
      );
    });
  });
});
