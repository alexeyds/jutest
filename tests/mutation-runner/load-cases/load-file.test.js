import path from "path";
import { jutest } from "jutest-stable";
import { loadFile } from "#mutation-runner/load-cases/load-file";
import { Result } from "#utils/result";

let fixturesDirectory = path.join(import.meta.dirname, "fixtures");

jutest("loadFile", s => {
  s.test("returns contents of the file", async t => {
    let result = await loadFile(path.join(fixturesDirectory, "mutations.txt"));
    t.same(result, Result.success("# tax is not added\nMutate: lib/price.js\n"));
  });

  s.test("fails when the file can't be read", async t => {
    let result = await loadFile(path.join(fixturesDirectory, "missing.txt"));
    t.same(result, Result.failure(["Can't read the file (ENOENT)"]));
  });
});
