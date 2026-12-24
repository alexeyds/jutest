import path from "path";
import { jutest } from "jutest";
import { MutationRunnerConfig } from "#mutation-runner/mutation-runner-config";

jutest.describe("MutationRunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new MutationRunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.equal(config.casesText, '');
      t.equal(config.testTimeout, 5000);
      t.equal(config.fileLoadTimeout, 30_000);
    });

    s.test("resolves root directory to absolute path", t => {
      let config = new MutationRunnerConfig({ rootDir: 'project' });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });
  });

  s.describe("#runtimeConfig", s => {
    s.test("returns params for running tests", t => {
      let params = { testTimeout: 100, fileLoadTimeout: 200 };
      t.same(new MutationRunnerConfig(params).runtimeConfig, params);
    });
  });
});
