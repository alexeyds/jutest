export function presentRunUsage({ runCommand='jutest' }={}) {
  return `Usage:

${runCommand} [options] [locations]

Locations are directories or files, optionally with line numbers:
  tests                      all test files in the directory
  tests/user.test.js         a single file
  tests/user.test.js:12      nearest test or suite at or above the line
  tests/user.test.js:12,40   multiple lines

Options:
  --tags <tag>           only run tests with this tag, e.g. "api" or "type=api"
  --exclude-tags <tag>   don't run tests with this tag
  --order <order>        "random" or "defined"
  --seed <number>        repeat the random order of a previous run
  --verbose              ask custom reporters for more details
  -h, --help             show this message

Use --tags and --exclude-tags multiple times to match any of the given tags.
Tags are ignored in files that are given with line numbers.

Other commands, use them with --help to learn more:
  jutest run-mutations   show which tests fail when the code is broken
  jutest run-scenarios   run scripts that show how the code is used
`;
}
