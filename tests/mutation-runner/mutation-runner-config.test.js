import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest";
import { Output } from "#reporters/output";
import { MutationRunnerConfig } from "#mutation-runner/mutation-runner-config";

jutest.describe("MutationRunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new MutationRunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.equal(config.casesText, '');
      t.equal(config.testTimeout, 5000);
      t.equal(config.fileLoadTimeout, 30_000);
      t.equal(config.output instanceof Output, true);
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

  s.describe("#reporterContext", s => {
    s.test("returns details needed by the reporter", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new MutationRunnerConfig({ rootDir: '/project', output });

      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
    });
  });
});
