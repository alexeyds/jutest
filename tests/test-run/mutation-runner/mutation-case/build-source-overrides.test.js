import path from "path";
import { mkdtemp, realpath, rm, symlink, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { jutest } from "jutest-stable";
import { buildSourceOverrides } from "#test-run/mutation-runner/mutation-case/build-source-overrides";
import { CaseValidationError } from "#test-run/mutation-runner/mutation-case/index";

jutest.describe("buildSourceOverrides", s => {
  s.setup(async (_assigns, { onCleanup }) => {
    let directory = await realpath(await mkdtemp(path.join(tmpdir(), 'jutest-')));
    onCleanup(() => rm(directory, { recursive: true }));

    let file = path.join(directory, 'source.js');
    await writeFile(file, "one two two aaa");

    return { directory, file };
  });

  s.test("returns patched sources by file path", async (t, { file }) => {
    let sourceOverrides = await buildSourceOverrides([{ file, search: "one", replace: "three" }]);
    t.same(sourceOverrides, { [file]: "three two two aaa" });
  });

  s.test("applies multiple mutations to the same file in order", async (t, { file }) => {
    let sourceOverrides = await buildSourceOverrides([
      { file, search: "one", replace: "three" },
      { file, search: "three two", replace: "four" },
    ]);

    t.same(sourceOverrides, { [file]: "four two aaa" });
  });

  s.test("inserts replacement text as is", async (t, { file }) => {
    let sourceOverrides = await buildSourceOverrides([{ file, search: "one", replace: "$& $1" }]);
    t.same(sourceOverrides, { [file]: "$& $1 two two aaa" });
  });

  s.test("uses real paths of symlinked files", async (t, { directory, file }) => {
    let link = path.join(directory, 'link.js');
    await symlink(file, link);
    let sourceOverrides = await buildSourceOverrides([{ file: link, search: "one", replace: "three" }]);

    t.same(Object.keys(sourceOverrides), [file]);
  });

  s.test("rejects when search text is missing from the file", async (t, { file }) => {
    await t.async.rejects(buildSourceOverrides([{ file, search: "five", replace: "" }]), /was not found/);
  });

  s.test("rejects when search text is not unique", async (t, { file }) => {
    await t.async.rejects(buildSourceOverrides([{ file, search: "two", replace: "" }]), /more than once/);
    await t.async.rejects(buildSourceOverrides([{ file, search: "aa", replace: "" }]), /more than once/);
  });

  s.test("rejects when mutation can't change anything", async (t, { file }) => {
    await t.async.rejects(buildSourceOverrides([{ file, search: "", replace: "one" }]), /is empty/);
    await t.async.rejects(buildSourceOverrides([{ file, search: "one", replace: "one" }]), /are the same/);
  });

  s.test("rejects when file can't be read", async (t, { directory }) => {
    let file = path.join(directory, 'missing.js');
    let mutations = [{ file, search: "one", replace: "" }];

    await t.async.rejects(buildSourceOverrides(mutations), `Can't read ${file} (ENOENT)`);
    await t.async.rejects(buildSourceOverrides(mutations), CaseValidationError);
  });

  s.test("rejects with validation error when mutation can't be applied", async (t, { file }) => {
    await t.async.rejects(buildSourceOverrides([{ file, search: "five", replace: "" }]), CaseValidationError);
  });
});
