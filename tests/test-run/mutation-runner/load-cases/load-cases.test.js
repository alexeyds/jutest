import path from "path";
import { jutest } from "jutest-stable";
import { loadCases } from "#test-run/mutation-runner/load-cases/index";
import { MutationCase } from "#test-run/mutation-runner/mutation-case";
import { MutationRunnerConfig } from "#test-run/mutation-runner/mutation-runner-config";
import { Result } from "#utils/result";

let rootDir = path.join(import.meta.dirname, "fixtures");
let priceMutations = path.join(rootDir, "mutations/price.txt");
let discountMutations = path.join(rootDir, "mutations/discount.txt");

function load(locations, config) {
  return loadCases(new MutationRunnerConfig({ locations, testRunnerConfig: { rootDir }, ...config }));
}

jutest("loadCases", s => {
  s.test("loads cases from a file", async t => {
    let result = await load(["mutations/discount.txt"]);

    t.same(result, Result.success([
      new MutationCase({
        file: discountMutations,
        title: "no discount",
        sourceOverrides: { [path.join(rootDir, "discount.js")]: "export let discount = 0;\n" },
        testFiles: [{ file: path.join(rootDir, "tests/discount-tests.js"), lines: [] }],
      }),
    ]));
  });

  s.test("returns cases of all files that match the config in a single list", async t => {
    let { value } = await load(["mutations"], { excludePaths: ["invalid-syntax.txt", "outdated.txt"] });

    t.same(value.map(({ file, title }) => [file, title]), [
      [discountMutations, "no discount"],
      [priceMutations, "free"],
      [priceMutations, "no tax"],
    ]);
  });

  s.test("fails without a file when mutation files can't be found", async t => {
    let result = await load(["missing.txt"]);
    t.same(result, Result.failure([{ file: null, details: `Can't read ${path.join(rootDir, "missing.txt")} (ENOENT)` }]));
  });

  s.test("fails with errors of all invalid files", async t => {
    let result = await load(["mutations"]);

    t.same(result, Result.failure([
      { file: path.join(rootDir, "mutations/invalid-syntax.txt"), details: 'Invalid syntax: unexpected "price.js" (line 1)' },
      { file: path.join(rootDir, "mutations/outdated.txt"), details: 'Case "# outdated": search text was not found in price.js (line 6)' },
    ]));
  });
});
