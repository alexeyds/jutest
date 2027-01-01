import { spawn } from "child_process";
import { once } from "events";
import { constants } from "os";

let SIGNAL_EXIT_CODE = 128;

export async function runInProcess(args, { rootDir }) {
  let isInterrupted = false;
  let waitForScenario = () => isInterrupted = true;
  process.on('SIGINT', waitForScenario);

  try {
    let [exitCode, signal] = await once(spawn(process.execPath, args, { cwd: rootDir, stdio: 'inherit' }), 'close');
    return { exitCode: exitCode ?? SIGNAL_EXIT_CODE + constants.signals[signal], isInterrupted };
  } finally {
    process.off('SIGINT', waitForScenario);
  }
}
