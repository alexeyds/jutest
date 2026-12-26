import { jutest } from "jutest-stable";
import { runJutestUserCode, trimStackFrames } from "#utils/user-code-boundary";

function framesOf(error) {
  return error.stack.split('\n').slice(1);
}

jutest("runJutestUserCode", s => {
  s.test("calls function with arguments and returns its result", async t => {
    t.equal(await runJutestUserCode((a, b) => `${a}-${b}`, "first", "second"), "first-second");
  });

  s.test("rejects with errors of the function", async t => {
    await t.async.rejects(runJutestUserCode(() => { throw new Error("oops"); }), "oops");
  });
});

jutest("trimStackFrames", s => {
  s.test("returns all frames when there is no boundary", t => {
    let frames = ["    at save (/user.js:1:2)", "    at /main.js:3:4"];
    t.same(trimStackFrames(frames), frames);
  });

  s.test("removes boundary and everything below it", t => {
    let frames = ["    at save (/user.js:1:2)", "    at runJutestUserCode (/jutest.js:3:4)", "    at /jutest.js:5:6"];
    t.same(trimStackFrames(frames), ["    at save (/user.js:1:2)"]);
  });

  s.test("removes frames of node's internal modules", t => {
    let frames = [
      "    at new URL (node:internal/url:816:25)",
      "    at save (/user.js:1:2)",
      "    at node:internal/main/run_main_module:33:47",
      "    at async node:internal/modules/esm/loader:639:26",
    ];

    t.same(trimStackFrames(frames), ["    at save (/user.js:1:2)"]);
  });

  s.test("keeps frames of node's public modules", t => {
    let frames = ["    at Object.readFileSync (node:fs:441:20)", "    at save (/user.js:1:2)"];
    t.same(trimStackFrames(frames), frames);
  });

  s.test("only keeps frames of the function called by runJutestUserCode", async t => {
    let error = await runJutestUserCode(function userCode() { return new Error("oops"); });
    let frames = trimStackFrames(framesOf(error));

    t.equal(frames.length, 1);
    t.match(frames[0], /^\s+at userCode /);
  });

  s.test("only keeps frames of async functions called by runJutestUserCode", async t => {
    let error = await runJutestUserCode(async function userCode() {
      await null;
      return new Error("oops");
    });
    let frames = trimStackFrames(framesOf(error));

    t.equal(frames.length, 1);
    t.match(frames[0], /^\s+at userCode /);
  });
});
