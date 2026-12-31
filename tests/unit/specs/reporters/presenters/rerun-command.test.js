import { jutest } from "jutest-stable";
import { presentRerunCommand } from "#reporters/presenters/rerun-command";
import { OutputMock } from "#tests/support/output-mock.js";

function present({ lines=[] }={}) {
  let context = { output: new OutputMock(), rootDir: "/project", runCommand: "bin/test" };
  return presentRerunCommand({ file: "/project/user.test.js", lines, comment: "2 failed" }, context);
}

jutest("presentRerunCommand", s => {
  s.test("includes command, shortened path and comment", t => {
    t.equal(present(), "bin/test ./user.test.js # 2 failed");
  });

  s.test("adds sorted and unique lines", t => {
    t.equal(present({ lines: [12, 4, 12] }), "bin/test ./user.test.js:4,12 # 2 failed");
  });
});
