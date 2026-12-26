import { jutest } from "jutest-stable";
import { readSourceLine } from "#utils/read-source-line";

let file = import.meta.filename;

jutest.describe("readSourceLine", s => {
  s.test("reads trimmed line", async t => {
    t.equal(await readSourceLine({ file, line: 1 }), 'import { jutest } from "jutest-stable";');
    t.equal(await readSourceLine({ file, line: 6 }), 'jutest.describe("readSourceLine", s => {');
    t.match(await readSourceLine({ file, line: 7 }), /^s\.test/);
  });

  s.test("describes missing files and lines", async t => {
    t.equal(await readSourceLine({ file: '/missing.js', line: 1 }), "(Unable to read file /missing.js)");
    t.equal(await readSourceLine({ file, line: 1000 }), `(Unable to read line ${file}:1000)`);
  });
});
