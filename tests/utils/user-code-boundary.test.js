import { jutest } from "jutest";
import { runJutestUserCode, trimStackFrames } from "#utils/user-code-boundary";

async function captureTrimmedFrames(userFunction) {
  try {
    await runJutestUserCode(userFunction);
  } catch (error) {
    let [, ...frames] = error.stack.split('\n');
    return trimStackFrames(frames);
  }
}

jutest.describe("user code boundary", s => {
  s.describe("runJutestUserCode", s => {
    s.test("calls function with given arguments and returns its result", async t => {
      t.same(await runJutestUserCode((...args) => args, 1, 2), [1, 2]);
      t.equal(await runJutestUserCode(async () => 'result'), 'result');
    });

    s.test("rejects with errors of the function", async t => {
      let error = new Error("oops");
      await t.async.rejects(runJutestUserCode(() => { throw error; }), error);
    });
  });

  s.describe("trimStackFrames", s => {
    s.test("only keeps frames above the boundary", async t => {
      let frames = await captureTrimmedFrames(function userCode() {
        throw new Error("oops");
      });

      t.equal(frames.length, 1);
      t.match(frames[0], /at userCode /);
    });

    s.test("only keeps frames above the boundary after await", async t => {
      async function nestedUserCode() {
        await null;
        throw new Error("oops");
      }

      let frames = await captureTrimmedFrames(async function userCode() {
        await nestedUserCode();
      });

      t.equal(frames.length, 2);
      t.match(frames[0], /at nestedUserCode /);
      t.match(frames[1], /at async userCode /);
    });

    s.test("keeps all frames if there is no boundary", t => {
      let frames = ["    at first (file.js:1:1)", "    at second (file.js:2:2)"];
      t.same(trimStackFrames(frames), frames);
    });
  });
});
