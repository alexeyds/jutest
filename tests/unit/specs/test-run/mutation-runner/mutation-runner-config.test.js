import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest-stable";
import { Output } from "#reporters/output";
import { MutationRunnerConfig } from "#test-run/mutation-runner/mutation-runner-config";
import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";

jutest.describe("MutationRunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new MutationRunnerConfig();

      t.same(config.locations, []);
      t.same(config.includeFilePatterns, ['*.txt']);
      t.same(config.excludePaths, ['node_modules']);
      t.equal(config.verbose, false);
      t.equal(config.runCommand, 'jutest run-mutations');
      t.equal(config.testRunnerConfig instanceof TestRunnerConfig, true);
    });

    s.test("builds config for running tests", t => {
      let { testRunnerConfig } = new MutationRunnerConfig({ testRunnerConfig: { testTimeout: 100 } });

      t.equal(testRunnerConfig.testTimeout, 100);
      t.equal(testRunnerConfig.fileLoadTimeout, 30_000);
    });

    s.test("uses the same verbosity for running tests", t => {
      let { testRunnerConfig } = new MutationRunnerConfig({ verbose: true });
      t.equal(testRunnerConfig.reporterContext.verbose, true);
    });

    s.test("keeps its own files separate from test files", t => {
      let config = new MutationRunnerConfig({
        locations: ['mutations'],
        includeFilePatterns: ['*.mutations'],
        excludePaths: ['drafts'],
      });

      t.same(config.locations, ['mutations']);
      t.same(config.includeFilePatterns, ['*.mutations']);
      t.same(config.excludePaths, ['drafts']);
      t.same(config.testRunnerConfig.locations, []);
      t.same(config.testRunnerConfig.includeFilePatterns, ['*.{test,spec}.*']);
      t.same(config.testRunnerConfig.excludePaths, ['node_modules']);
    });
  });

  s.describe("#rootDir", s => {
    s.test("is the same as for running tests", t => {
      let config = new MutationRunnerConfig({ testRunnerConfig: { rootDir: 'project' } });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });
  });

  s.describe("#reporterContext", s => {
    s.test("returns details needed by the reporter", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new MutationRunnerConfig({
        runCommand: 'yarn check-mutations',
        verbose: true,
        testRunnerConfig: { rootDir: '/project', output, runCommand: 'yarn test' },
      });

      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
      t.equal(reporterContext.runCommand, 'yarn check-mutations');
      t.equal(reporterContext.verbose, true);
    });
  });
});
