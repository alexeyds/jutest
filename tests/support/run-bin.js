import path from "path";
import { spawn } from "child_process";
import { once } from "events";
import { text } from "stream/consumers";

let binDir = path.resolve(import.meta.dirname, '../../bin');

export async function runBin(name, { args=[], input='', cwd }) {
  let childProcess = spawn(process.execPath, [path.join(binDir, name), ...args], { cwd });
  let closed = once(childProcess, 'close');
  childProcess.stdin.end(input);

  let output = await text(childProcess.stderr);
  let [exitCode] = await closed;

  return { exitCode, output };
}
