import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest-stable";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";

jutest.describe("TestRunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new TestRunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.same(config.locations, []);
      t.same(config.includeTestFilePatterns, ['*.{test,spec}.*']);
      t.same(config.excludeTestPaths, ['node_modules']);
      t.same(config.includeTags, {});
      t.same(config.excludeTags, {});
      t.equal(config.order, 'random');
      t.equal(Number.isInteger(config.seed), true);
      t.equal(config.testTimeout, 5000);
      t.equal(config.fileLoadTimeout, 30_000);
      t.equal(config.setupFile, null);
      t.equal(config.runCommand, 'jutest');
      t.equal(config.output instanceof Output, true);
      t.equal(config.reporters, progressReporterPreset);
    });

    s.test("uses defaults for undefined params", t => {
      let config = new TestRunnerConfig({ testTimeout: undefined });
      t.equal(config.testTimeout, 5000);
    });

    s.test("resolves root directory to absolute path", t => {
      let config = new TestRunnerConfig({ rootDir: 'project' });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });

    s.test("resolves setup file from root directory", t => {
      let config = new TestRunnerConfig({ rootDir: '/project', setupFile: 'tests/setup.js' });
      t.equal(config.setupFile, '/project/tests/setup.js');
    });

    s.test("only keeps seed when tests run in random order", t => {
      t.equal(new TestRunnerConfig({ order: 'random', seed: 123 }).seed, 123);
      t.equal(new TestRunnerConfig({ order: 'defined', seed: 123 }).seed, null);
    });
  });

  s.describe("#runtimeConfig", s => {
    s.test("returns params for running tests", t => {
      let params = { setupFile: '/project/setup.js', testTimeout: 100, fileLoadTimeout: 200 };
      t.same(new TestRunnerConfig(params).runtimeConfig, params);
    });

    s.test("can be passed between workers", t => {
      let { runtimeConfig } = new TestRunnerConfig();
      t.same(structuredClone(runtimeConfig), runtimeConfig);
    });
  });

  s.describe("#reporterContext", s => {
    s.test("returns details shared between reporters", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new TestRunnerConfig({ rootDir: '/project', runCommand: 'bin/test', output });

      t.same(Object.keys(reporterContext).sort(), ['output', 'rootDir', 'runCommand']);
      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
      t.equal(reporterContext.runCommand, 'bin/test');
    });
  });
});
