import { jutest } from "jutest-stable";
import { RunArgsError } from "#cli/parse-options";
import { parseRunArgs } from "#cli/parse-run-args";

jutest.describe("parseRunArgs", s => {
  s.test("returns empty config without arguments", t => {
    t.same(parseRunArgs([]), { config: {}, isHelpRequested: false });
  });

  s.test("parses locations", t => {
    let { config } = parseRunArgs(['tests', 'user.test.js:12,40']);
    t.same(config, { locations: ['tests', 'user.test.js:12,40'] });
  });

  s.test("parses tags with and without values", t => {
    let { config } = parseRunArgs(['--tags', 'api', '--tags=type=db', '--exclude-tags', 'query=a=b']);
    t.same(config, { includeTags: { api: true, type: 'db' }, excludeTags: { query: 'a=b' } });
  });

  s.test("collects all values of the same tag", t => {
    let { config } = parseRunArgs(['--tags', 'type=api', '--tags', 'type=db']);
    t.same(config, { includeTags: { type: ['api', 'db'] } });
  });

  s.test("does not treat arguments after tags as more tags", t => {
    let { config } = parseRunArgs(['--tags', 'api', 'tests']);
    t.same(config, { locations: ['tests'], includeTags: { api: true } });
  });

  s.test("parses order", t => {
    t.same(parseRunArgs(['--order', 'defined']).config, { order: 'defined' });
    t.same(parseRunArgs(['--order', 'random']).config, { order: 'random' });
  });

  s.test("uses random order when given a seed", t => {
    t.same(parseRunArgs(['--seed', '0']).config, { seed: 0, order: 'random' });
    t.same(parseRunArgs(['--seed', '5', '--order', 'defined']).config, { seed: 5, order: 'defined' });
  });

  s.test("parses verbose flag", t => {
    t.same(parseRunArgs(['--verbose']).config, { verbose: true });
  });

  s.test("detects help option", t => {
    t.equal(parseRunArgs(['--help']).isHelpRequested, true);
    t.equal(parseRunArgs(['-h']).isHelpRequested, true);
  });

  s.test("throws on invalid arguments", t => {
    t.throws(() => parseRunArgs(['--missing']), RunArgsError);
    t.throws(() => parseRunArgs(['--missing']), /Unknown option '--missing'/);
    t.throws(() => parseRunArgs(['--seed']), RunArgsError);
    t.throws(() => parseRunArgs(['--seed', 'abc']), /Seed must be a number, got "abc"/);
    t.throws(() => parseRunArgs(['--order', 'other']), /Order must be one of: random, defined, got "other"/);
  });
});
