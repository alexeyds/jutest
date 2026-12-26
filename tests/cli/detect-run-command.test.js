import { jutest } from "jutest-stable";
import { detectRunCommand } from "#cli/detect-run-command";

function detect(scriptPath, packageManager) {
  return detectRunCommand({ scriptPath, currentDirectory: '/project', packageManager });
}

jutest.describe("detectRunCommand", s => {
  s.test("returns relative path for scripts inside current directory", t => {
    t.equal(detect('/project/bin/test'), 'bin/test');
    t.equal(detect('/project/bin/test', 'yarn/1.22.22 npm/? node/v26.15.0'), 'bin/test');
  });

  s.test("keeps scripts at the top of current directory runnable", t => {
    t.equal(detect('/project/run-tests'), './run-tests');
  });

  s.test("uses package manager for installed executables", t => {
    let scriptPath = '/project/node_modules/.bin/jutest';

    t.equal(detect(scriptPath, 'yarn/1.22.22 npm/? node/v26.15.0'), 'yarn jutest');
    t.equal(detect(scriptPath, 'npm/11.21.3 node/v26.15.0'), 'npx jutest');
    t.equal(detect(scriptPath, ''), 'npx jutest');
  });

  s.test("uses package manager for executables installed in parent directory", t => {
    t.equal(detect('/node_modules/.bin/jutest', 'yarn/1.22.22'), 'yarn jutest');
  });

  s.test("returns script name for scripts outside of current directory", t => {
    t.equal(detect('/usr/local/bin/jutest'), 'jutest');
  });

  s.test("returns nothing if there is no script", t => {
    t.equal(detect(''), undefined);
  });
});
