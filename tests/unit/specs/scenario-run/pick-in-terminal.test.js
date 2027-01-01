import { PassThrough } from "stream";
import { jutest } from "jutest-stable";
import { ScenarioPicker } from "#scenario-run/scenario-picker";
import { pickInTerminal } from "#scenario-run/pick-in-terminal";
import { OutputMock } from "#tests/support/output-mock.js";

let Keys = { up: "\x1b[A", down: "\x1b[B", enter: "\r", backspace: "\x7f", ctrlC: "\x03", ctrlD: "\x04" };

async function pick(keys) {
  let rawModes = [];
  let input = Object.assign(new PassThrough(), { setRawMode: isRaw => rawModes.push(isRaw) });
  let output = new OutputMock();
  let picker = new ScenarioPicker(["cart", "price", "user"].map(name => ({ name, pathInLocation: name })));

  let picked = pickInTerminal(picker, { input, output, terminal: { columns: 80, rows: 40 } });
  input.write(keys.join(""));
  let scenario = await picked;

  return { name: scenario?.name ?? null, rawModes, text: output.text };
}

jutest("pickInTerminal", s => {
  s.test("returns the scenario selected with arrows", async t => {
    let { name } = await pick([Keys.down, Keys.down, Keys.up, Keys.enter]);
    t.equal(name, "price");
  });

  s.test("filters scenarios by typed text", async t => {
    let { name } = await pick(["u", "x", Keys.backspace, Keys.enter]);
    t.equal(name, "user");
  });

  s.test("ignores enter when nothing matches", async t => {
    let { name } = await pick(["x", Keys.enter, Keys.backspace, Keys.enter]);
    t.equal(name, "cart");
  });

  s.test("returns null when it's closed", async t => {
    t.equal((await pick([Keys.ctrlC])).name, null);
    t.equal((await pick([Keys.ctrlD])).name, null);
  });

  s.test("restores the terminal", async t => {
    let { rawModes, text } = await pick([Keys.enter]);

    t.same(rawModes, [true, false]);
    t.equal(text.endsWith("\x1b[?25h"), true);
  });
});
