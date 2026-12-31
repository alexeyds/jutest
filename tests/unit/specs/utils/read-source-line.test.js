import path from "path";
import { jutest } from "jutest-stable";
import { readSourceLine } from "#utils/read-source-line";

let file = path.join(import.meta.dirname, "fixtures/source-lines.txt");

jutest("readSourceLine", s => {
  s.test("returns line by its number, starting from 1", async t => {
    t.equal(await readSourceLine({ file, line: 1 }), "let total = add(1, 2);");
  });

  s.test("removes indentation", async t => {
    t.equal(await readSourceLine({ file, line: 3 }), "subtract(total, 1);");
  });

  s.test("returns empty string for empty lines", async t => {
    t.equal(await readSourceLine({ file, line: 2 }), "");
  });

  s.test("reads overridden sources instead of files", async t => {
    let sourceOverrides = { [file]: "let total = 0;" };
    t.equal(await readSourceLine({ file, line: 1 }, { sourceOverrides }), "let total = 0;");
  });

  s.test("returns explanation when the line doesn't exist", async t => {
    t.equal(await readSourceLine({ file, line: 100 }), `(Unable to read line ${file}:100)`);
  });

  s.test("returns explanation when the file can't be read", async t => {
    let missingFile = "/project/missing.js";
    t.equal(await readSourceLine({ file: missingFile, line: 1 }), "(Unable to read file /project/missing.js)");
  });
});
