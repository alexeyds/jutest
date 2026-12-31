export let MUTATIONS_EXAMPLE = `Tests:
- tests/price.test.js

# tax is not added
Mutate: lib/price.js
<<<<<<< SEARCH
  return price + tax;
=======
  return price;
>>>>>>> REPLACE
`;

export function presentMutationsUsage({ runCommand='jutest run-mutations' }={}) {
  return `Shows which tests fail when you deliberately break the code.
You write the mutations, there's no score. Files on disk are never changed.

Usage:

${runCommand} [options] [locations]

Locations are files with mutations, optionally with line numbers, or directories:
  mutations                   all .txt files in the directory
  mutations/price.txt         a single file
  mutations/price.txt:12      nearest case at or above the line
  mutations/price.txt:12,40   multiple lines

Example of a file with mutations:

${MUTATIONS_EXAMPLE}
- "Tests:" is a list of test files or directories to run, optionally with line numbers. It goes first and applies to all cases in the file.
- Every case starts with a "# title" and has one or more "Mutate:" blocks.
- "Mutate:" takes a file and one or more search blocks. SEARCH text should match the file exactly once.

Options:
  --verbose              show full errors of failed tests, and don't shorten lists

Options for running tests:
  --tags <tag>           only run tests with this tag, e.g. "api" or "type=api"
  --exclude-tags <tag>   don't run tests with this tag
  --order <order>        "random" or "defined"
  --seed <number>        use the same random order every time
  -h, --help             show this message

Exit code is 0 if at least one test fails with every mutation, and 1 otherwise.
`;
}
