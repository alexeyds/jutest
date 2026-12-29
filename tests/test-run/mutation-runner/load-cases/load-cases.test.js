import path from "path";
import { jutest } from "jutest-stable";
import { loadCases } from "#test-run/mutation-runner/load-cases/index";
import { MutationCase } from "#test-run/mutation-runner/mutation-case";
import { Result } from "#utils/result";

let rootDir = path.join(import.meta.dirname, "fixtures");

function load(files) {
  return loadCases(files, { rootDir });
}

jutest("loadCases", s => {
  s.test("loads cases from a file", async t => {
    let result = await load(["mutations/discount.txt"]);

    t.same(result, Result.success([
      new MutationCase({
        file: "mutations/discount.txt",
        title: "no discount",
        sourceOverrides: { [path.join(rootDir, "discount.js")]: "export let discount = 0;\n" },
        testLocations: ["tests/discount.test.js"],
      }),
    ]));
  });

  s.test("returns cases of all files in a single list", async t => {
    let { value } = await load(["mutations/price.txt", "mutations/discount.txt"]);

    t.same(value.map(({ file, title }) => [file, title]), [
      ["mutations/price.txt", "free"],
      ["mutations/price.txt", "no tax"],
      ["mutations/discount.txt", "no discount"],
    ]);
  });

  s.test("fails when a file can't be read", async t => {
    let result = await load(["mutations/missing.txt"]);
    t.same(result, Result.failure([{ file: "mutations/missing.txt", details: "Can't read the file (ENOENT)" }]));
  });

  s.test("fails with errors of all invalid files", async t => {
    let result = await load(["mutations/invalid-syntax.txt", "mutations/price.txt", "mutations/outdated.txt"]);

    t.same(result, Result.failure([
      { file: "mutations/invalid-syntax.txt", details: 'Invalid syntax: unexpected "price.js" (line 1)' },
      { file: "mutations/outdated.txt", details: 'Case "# outdated": search text was not found in price.js (line 6)' },
    ]));
  });
});
