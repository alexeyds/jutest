import path from "path";
import { mkdtemp, realpath, rm, symlink } from "fs/promises";
import { tmpdir } from "os";
import { jutest } from "jutest-stable";
import { buildCases } from "#test-run/mutation-runner/load-cases/build-cases";
import { MutationCase } from "#test-run/mutation-runner/mutation-case";
import { Result } from "#utils/result";

let fixturesDirectory = path.join(import.meta.dirname, "fixtures");
let priceFile = path.join(fixturesDirectory, "price.js");
let discountFile = path.join(fixturesDirectory, "discount.js");

function buildEdit({ search="price = 100", replace="price = 0" }={}) {
  return { search, replace, lineNumber: 5 };
}

function buildMutation({ file="price.js", edits=[buildEdit()] }={}) {
  return { file, lineNumber: 4, edits };
}

function buildParsedCase({ title="case", mutations=[buildMutation()] }={}) {
  return { title, lineNumber: 3, mutations };
}

function build({ testFiles=[], parsedCases=[buildParsedCase()], rootDir=fixturesDirectory }={}) {
  return buildCases({ file: "mutations/price.txt", parsedCases, testFiles }, { rootDir });
}

async function buildOverrides(mutations, { rootDir }={}) {
  let { value: [mutationCase] } = await build({ parsedCases: [buildParsedCase({ mutations })], rootDir });
  return mutationCase.sourceOverrides;
}

async function buildErrors(mutation) {
  let { errors } = await build({ parsedCases: [buildParsedCase({ mutations: [mutation] })] });
  return errors;
}

jutest("buildCases", s => {
  s.test("builds mutation cases", async t => {
    let result = await build({
      testFiles: [{ file: "/project/price.test.js", lines: [] }],
      parsedCases: [buildParsedCase({ title: "free" })],
    });

    t.same(result, Result.success([
      new MutationCase({
        file: "mutations/price.txt",
        title: "free",
        sourceOverrides: { [priceFile]: "export let price = 0;\nexport let tax = 10;\n" },
        testFiles: [{ file: "/project/price.test.js", lines: [] }],
      }),
    ]));
  });

  s.test("keeps the order of cases", async t => {
    let { value } = await build({ parsedCases: [buildParsedCase({ title: "first" }), buildParsedCase({ title: "second" })] });
    t.same(value.map(({ title }) => title), ["first", "second"]);
  });

  s.describe("source overrides", s => {
    s.test("include all mutated files", async t => {
      let overrides = await buildOverrides([
        buildMutation(),
        buildMutation({ file: "discount.js", edits: [buildEdit({ search: "5", replace: "0" })] }),
      ]);

      t.same(overrides, {
        [priceFile]: "export let price = 0;\nexport let tax = 10;\n",
        [discountFile]: "export let discount = 0;\n",
      });
    });

    s.test("apply each edit to the result of the previous one", async t => {
      let edits = [buildEdit({ search: "100", replace: "200" }), buildEdit({ search: "200", replace: "300" })];
      let overrides = await buildOverrides([buildMutation({ edits })]);

      t.same(overrides, { [priceFile]: "export let price = 300;\nexport let tax = 10;\n" });
    });

    s.test("combine separate mutations of the same file", async t => {
      let overrides = await buildOverrides([
        buildMutation(),
        buildMutation({ edits: [buildEdit({ search: "tax = 10", replace: "tax = 0" })] }),
      ]);

      t.same(overrides, { [priceFile]: "export let price = 0;\nexport let tax = 0;\n" });
    });

    s.test("insert special replacement patterns as they are", async t => {
      let edits = [buildEdit({ search: "5", replace: "'$&'" })];
      let overrides = await buildOverrides([buildMutation({ file: "discount.js", edits })]);

      t.same(overrides, { [discountFile]: "export let discount = '$&';\n" });
    });
  });

  s.describe("symlinked source files", s => {
    s.setup(async (_assigns, { onCleanup }) => {
      let linkDirectory = await mkdtemp(path.join(tmpdir(), "jutest-"));
      onCleanup(() => rm(linkDirectory, { recursive: true }));
      await symlink(priceFile, path.join(linkDirectory, "price.js"));

      return { linkDirectory };
    });

    s.test("are overridden by their real path", async (t, { linkDirectory }) => {
      let overrides = await buildOverrides([buildMutation()], { rootDir: linkDirectory });
      t.same(Object.keys(overrides), [await realpath(priceFile)]);
    });
  });

  s.describe("errors", s => {
    s.test("include source files that can't be read", async t => {
      let errors = await buildErrors(buildMutation({ file: "missing.js" }));
      t.same(errors, [`Case "# case": can't read missing.js, ENOENT (line 4)`]);
    });

    s.test("include search text that is not found", async t => {
      let errors = await buildErrors(buildMutation({ edits: [buildEdit({ search: "discount" })] }));
      t.same(errors, ['Case "# case": search text was not found in price.js (line 5)']);
    });

    s.test("include search text that is found more than once", async t => {
      let errors = await buildErrors(buildMutation({ edits: [buildEdit({ search: "export" })] }));
      t.same(errors, ['Case "# case": search text was found more than once in price.js (line 5)']);
    });

    s.test("are returned for all invalid cases", async t => {
      let invalidMutations = [buildMutation({ file: "missing.js" })];
      let result = await build({
        parsedCases: [
          buildParsedCase({ title: "first", mutations: invalidMutations }),
          buildParsedCase({ title: "second" }),
          buildParsedCase({ title: "third", mutations: invalidMutations }),
        ],
      });

      t.same(result, Result.failure([
        `Case "# first": can't read missing.js, ENOENT (line 4)`,
        `Case "# third": can't read missing.js, ENOENT (line 4)`,
      ]));
    });
  });
});
