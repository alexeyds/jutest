import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest-stable";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { RunnerConfig } from "#runner/runner-config";

jutest.describe("RunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new RunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.same(config.locationsToRun, []);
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
      let config = new RunnerConfig({ testTimeout: undefined });
      t.equal(config.testTimeout, 5000);
    });

    s.test("resolves root directory to absolute path", t => {
      let config = new RunnerConfig({ rootDir: 'project' });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });

    s.test("resolves setup file from root directory", t => {
      let config = new RunnerConfig({ rootDir: '/project', setupFile: 'tests/setup.js' });
      t.equal(config.setupFile, '/project/tests/setup.js');
    });
  });

  s.describe("#runManifestConfig", s => {
    s.test("returns params for choosing tests to run", t => {
      let params = {
        rootDir: '/project',
        locationsToRun: ['tests'],
        includeTestFilePatterns: ['*.check.js'],
        excludeTestPaths: ['fixtures'],
        includeTags: { api: true },
        excludeTags: { slow: true },
        seed: 123,
      };

      t.same(new RunnerConfig(params).runManifestConfig, params);
    });

    s.test("has no seed when tests run in defined order", t => {
      let { runManifestConfig } = new RunnerConfig({ order: 'defined', seed: 123 });
      t.equal(runManifestConfig.seed, null);
    });
  });

  s.describe("#runtimeConfig", s => {
    s.test("returns params for running tests", t => {
      let params = { setupFile: '/project/setup.js', testTimeout: 100, fileLoadTimeout: 200 };
      t.same(new RunnerConfig(params).runtimeConfig, params);
    });

    s.test("can be passed between workers", t => {
      let { runtimeConfig } = new RunnerConfig();
      t.same(structuredClone(runtimeConfig), runtimeConfig);
    });
  });

  s.describe("#reporterContext", s => {
    s.test("returns details shared between reporters", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new RunnerConfig({ rootDir: '/project', runCommand: 'bin/test', output });

      t.same(Object.keys(reporterContext).sort(), ['output', 'rootDir', 'runCommand']);
      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
      t.equal(reporterContext.runCommand, 'bin/test');
    });
  });
});
